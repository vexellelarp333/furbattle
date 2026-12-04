const fallbackImg = "data:image/svg+xml;utf8,<svg xmlns='http://w3.org' width='300' height='300' viewBox='0 0 300 300'><rect width='300' height='300' fill='%23ffe5ec'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='22' fill='%23ff4d94'>🐾 Нет фото</text></svg>";

let allCharacters = [];
let activePool = [];
let leftChar = null;
let rightChar = null;
let round = 1;
let hasVoted = false;

// Загружаем персонажей из HTML-шаблонов
function loadCharactersFromHTML() {
  const savedVotes = JSON.parse(localStorage.getItem('furryVotes')) || {};
  const templates = document.querySelectorAll('#cards-pool .character-template');

  allCharacters = Array.from(templates).map(el => {
    const id = el.dataset.id;
    const baseVotes = parseInt(el.dataset.votes, 10) || 0;
    return {
      id: id,
      name: el.dataset.name || "Без имени",
      species: el.dataset.species || "Неизвестный вид",
      image: el.dataset.img || fallbackImg,
      votes: savedVotes[id] !== undefined ? savedVotes[id] : baseVotes
    };
  });
}

function saveVotes() {
  const votesMap = {};
  allCharacters.forEach(c => { votesMap[c.id] = c.votes; });
  localStorage.setItem('furryVotes', JSON.stringify(votesMap));
}

// Запуск или перезапуск турнира на выбывание
function startTournament() {
  activePool = [...allCharacters];
  round = 1;
  leftChar = null;
  rightChar = null;

  document.getElementById('round-counter').textContent = `Раунд: ${round}`;
  document.getElementById('battle-arena').classList.remove('hidden');
  document.getElementById('champion-screen').classList.add('hidden');
  updateAliveCounter();

  if (activePool.length < 2) {
    alert("Добавь минимум 2 карточки в #cards-pool в index.html!");
    return;
  }

  // Выбираем первых двух случайных соперников
  const shuffled = [...activePool].sort(() => Math.random() - 0.5);
  leftChar = shuffled[0];
  rightChar = shuffled[1];
  renderArena();
}

function updateAliveCounter() {
  document.getElementById('alive-counter').textContent = `В игре: ${activePool.length}`;
}

function renderArena() {
  hasVoted = false;
  document.getElementById('next-btn').classList.add('hidden');

  ['left', 'right'].forEach(side => {
    document.getElementById(`card-${side}`).classList.remove('voted', 'winner', 'eliminated');
  });

  renderCard('left', leftChar);
  renderCard('right', rightChar);
}

function renderCard(side, char) {
  const imgEl = document.getElementById(`img-${side}`);
  imgEl.src = char.image;
  imgEl.alt = char.name;
  imgEl.onerror = () => { imgEl.src = fallbackImg; };

  document.getElementById(`name-${side}`).textContent = char.name;
  document.getElementById(`species-${side}`).textContent = char.species;
}

function vote(side) {
  if (hasVoted || !leftChar || !rightChar) return;
  hasVoted = true;

  const winner = side === 'left' ? leftChar : rightChar;
  const loser = side === 'left' ? rightChar : leftChar;

  winner.votes++;
  saveVotes();

  // Удаляем проигравшего из списка оставшихся участников
  activePool = activePool.filter(c => c.id !== loser.id);
  updateAliveCounter();

  // Расчёт и показ статистики
  const total = leftChar.votes + rightChar.votes;
  const pctLeft = total > 0 ? Math.round((leftChar.votes / total) * 100) : 50;
  const pctRight = 100 - pctLeft;

  document.getElementById('pct-left').textContent = `${pctLeft}%`;
  document.getElementById('votes-left').textContent = `${leftChar.votes} голосов`;
  document.getElementById('pct-right').textContent = `${pctRight}%`;
  document.getElementById('votes-right').textContent = `${rightChar.votes} голосов`;

  document.getElementById('card-left').classList.add('voted');
  document.getElementById('card-right').classList.add('voted');

  document.getElementById(`card-${side}`).classList.add('winner');
  document.getElementById(`card-${side === 'left' ? 'right' : 'left'}`).classList.add('eliminated');

  const nextBtn = document.getElementById('next-btn');
  nextBtn.textContent = activePool.length === 1 ? 'Показать чемпиона 👑' : 'Следующий раунд ➔';
  nextBtn.classList.remove('hidden');
}

function nextRound() {
  // Если остался только 1 персонаж — объявляем его чемпионом
  if (activePool.length === 1) {
    showChampion(activePool[0]);
    return;
  }

  round++;
  document.getElementById('round-counter').textContent = `Раунд: ${round}`;

  // Победитель прошлого раунда остаётся, берём случайного соперника из оставшихся
  const isLeftAlive = activePool.some(c => c.id === leftChar.id);
  const survivor = isLeftAlive ? leftChar : rightChar;
  const challengers = activePool.filter(c => c.id !== survivor.id);
  const nextOpponent = challengers[Math.floor(Math.random() * challengers.length)];

  if (isLeftAlive) {
    leftChar = survivor;
    rightChar = nextOpponent;
  } else {
    rightChar = survivor;
    leftChar = nextOpponent;
  }

  renderArena();
}

function showChampion(champ) {
  document.getElementById('battle-arena').classList.add('hidden');
  document.getElementById('next-btn').classList.add('hidden');

  const screen = document.getElementById('champion-screen');
  screen.classList.remove('hidden');

  const imgEl = document.getElementById('champ-img');
  imgEl.src = champ.image;
  imgEl.onerror = () => { imgEl.src = fallbackImg; };

  document.getElementById('champ-name').textContent = champ.name;
  document.getElementById('champ-species').textContent = champ.species;
  document.getElementById('champ-votes').textContent = `Всего голосов в рейтинге: 💖 ${champ.votes}`;
}

function toggleLeaderboard() {
  const modal = document.getElementById('leaderboard-modal');
  modal.classList.toggle('hidden');

  if (!modal.classList.contains('hidden')) {
    const list = document.getElementById('leaderboard-list');
    const sorted = [...allCharacters].sort((a, b) => b.votes - a.votes);
    list.innerHTML = sorted.map((c, i) =>
      `<li><span>${i + 1}. <b>${c.name}</b> (${c.species})</span> <span>💖 ${c.votes}</span></li>`
    ).join('');
  }
}

function resetStats() {
  localStorage.removeItem('furryVotes');
  loadCharactersFromHTML();
  toggleLeaderboard();
  startTournament();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('card-left').addEventListener('click', () => vote('left'));
  document.getElementById('card-right').addEventListener('click', () => vote('right'));
  document.getElementById('next-btn').addEventListener('click', nextRound);
  document.getElementById('restart-btn').addEventListener('click', startTournament);
  document.getElementById('play-again-btn').addEventListener('click', startTournament);
  document.getElementById('top-btn').addEventListener('click', toggleLeaderboard);
  document.getElementById('close-top').addEventListener('click', toggleLeaderboard);
  document.getElementById('reset-btn').addEventListener('click', resetStats);

  loadCharactersFromHTML();
  startTournament();
});
