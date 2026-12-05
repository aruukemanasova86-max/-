const COLS = 10;
const ROWS = 20;

const COLORS = [
    "#32eaff",
    "#a15cff",
    "#ff4fd8",
    "#ffe45e",
    "#54ff91",
    "#ff914d",
    "#5887ff"
];

const SHAPES = [
    [[1, 1, 1, 1]],

    [[1, 0, 0],
     [1, 1, 1]],

    [[0, 0, 1],
     [1, 1, 1]],

    [[1, 1],
     [1, 1]],

    [[0, 1, 1],
     [1, 1, 0]],

    [[0, 1, 0],
     [1, 1, 1]],

    [[1, 1, 0],
     [0, 1, 1]]
];

const boardElement = document.getElementById("game-board");
const nextElement = document.getElementById("next-piece");

const scoreElement = document.getElementById("score");
const highScoreElement = document.getElementById("high-score");
const levelElement = document.getElementById("level");
const linesElement = document.getElementById("lines");
const comboElement = document.getElementById("combo");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const statusElement = document.getElementById("status");

const startButton = document.getElementById("start-btn");
const pauseButton = document.getElementById("pause-btn");
const restartButton = document.getElementById("restart-btn");

let board = [];
let currentPiece = null;
let nextPiece = null;

let score = 0;
let lines = 0;
let level = 1;
let combo = 0;

let highScore = Number(localStorage.getItem("neonTetrisRecord")) || 0;

let running = false;
let paused = false;
let gameOver = false;

let dropInterval = 800;
let lastDrop = 0;
let animationId = null;

highScoreElement.textContent = highScore;


// Создание пустого игрового поля
function createBoard() {
    board = [];

    for (let row = 0; row < ROWS; row++) {
        board.push(Array(COLS).fill(0));
    }
}


// Создание новой фигуры
function createPiece() {
    const index = Math.floor(Math.random() * SHAPES.length);

    return {
        shape: SHAPES[index].map(row => [...row]),
        color: COLORS[index],
        x: 3,
        y: 0
    };
}


// Проверка столкновений
function isValid(piece, offsetX = 0, offsetY = 0, shape = piece.shape) {
    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {

            if (!shape[y][x]) continue;

            const newX = piece.x + x + offsetX;
            const newY = piece.y + y + offsetY;

            if (newX < 0 || newX >= COLS || newY >= ROWS) {
                return false;
            }

            if (newY >= 0 && board[newY][newX]) {
                return false;
            }
        }
    }

    return true;
}


// Поворот фигуры
function rotatePiece() {
    const rotated = currentPiece.shape[0].map((_, index) =>
        currentPiece.shape.map(row => row[index]).reverse()
    );

    if (isValid(currentPiece, 0, 0, rotated)) {
        currentPiece.shape = rotated;
        draw();
    }
}


// Закрепление фигуры на поле
function lockPiece() {
    currentPiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                const boardY = currentPiece.y + y;
                const boardX = currentPiece.x + x;

                if (boardY < 0) {
                    endGame();
                    return;
                }

                board[boardY][boardX] = currentPiece.color;
            }
        });
    });

    clearLines();

    currentPiece = nextPiece;
    nextPiece = createPiece();

    if (!isValid(currentPiece)) {
        endGame();
        return;
    }

    draw();
}


// Удаление заполненных линий
function clearLines() {
    let cleared = 0;

    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== 0)) {
            board.splice(y, 1);
            board.unshift(Array(COLS).fill(0));

            cleared++;
            y++;
        }
    }

    if (cleared > 0) {
        combo++;

        const points = [0, 100, 300, 500, 800];
        score += points[cleared] * level;

        lines += cleared;
        level = Math.floor(lines / 10) + 1;

        dropInterval = Math.max(100, 800 - (level - 1) * 65);
    } else {
        combo = 0;
    }

    updateStatistics();
}


// Обновление статистики
function updateStatistics() {
    scoreElement.textContent = score;
    linesElement.textContent = lines;
    levelElement.textContent = level;
    comboElement.textContent = combo;

    if (score > highScore) {
        highScore = score;
        highScoreElement.textContent = highScore;

        localStorage.setItem("neonTetrisRecord", highScore);
    }
}


// Отрисовка игрового поля
function draw() {
    boardElement.innerHTML = "";

    const ghostY = getGhostY();

    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {

            const cell = document.createElement("div");
            cell.classList.add("cell");

            let color = board[y][x];

            if (
                currentPiece &&
                y >= currentPiece.y &&
                y < currentPiece.y + currentPiece.shape.length &&
                x >= currentPiece.x &&
                x < currentPiece.x + currentPiece.shape[0].length
            ) {
                const pieceY = y - currentPiece.y;
                const pieceX = x - currentPiece.x;

                if (currentPiece.shape[pieceY][pieceX]) {
                    color = currentPiece.color;
                }
            }

            if (
                currentPiece &&
                y >= ghostY &&
                y < ghostY + currentPiece.shape.length &&
                x >= currentPiece.x &&
                x < currentPiece.x + currentPiece.shape[0].length
            ) {
                const pieceY = y - ghostY;
                const pieceX = x - currentPiece.x;

                if (
                    currentPiece.shape[pieceY][pieceX] &&
                    !board[y][x] &&
                    !(y >= currentPiece.y &&
                      y < currentPiece.y + currentPiece.shape.length &&
                      x >= currentPiece.x &&
                      x < currentPiece.x + currentPiece.shape[0].length &&
                      currentPiece.shape[y - currentPiece.y][x - currentPiece.x])
                ) {
                    cell.classList.add("ghost");
                    cell.style.color = currentPiece.color;
                }
            }

            if (color) {
                cell.classList.add("filled");
                cell.style.background = color;
                cell.style.color = color;
            }

            boardElement.appendChild(cell);
        }
    }

    drawNextPiece();
}


// Определение положения призрачной фигуры
function getGhostY() {
    if (!currentPiece) return 0;

    let ghostY = currentPiece.y;

    while (isValid(currentPiece, 0, ghostY - currentPiece.y + 1)) {
        ghostY++;
    }

    return ghostY;
}


// Отображение следующей фигуры
function drawNextPiece() {
    nextElement.innerHTML = "";

    const grid = document.createElement("div");
    grid.classList.add("preview-grid");

    const shape = nextPiece.shape;

    for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
            const cell = document.createElement("div");
            cell.classList.add("preview-cell");

            if (shape[y] && shape[y][x]) {
                cell.classList.add("filled");
                cell.style.background = nextPiece.color;
                cell.style.color = nextPiece.color;
            }

            grid.appendChild(cell);
        }
    }

    nextElement.appendChild(grid);
}


// Движение фигуры
function movePiece(direction) {
    if (!running || paused || gameOver) return;

    if (isValid(currentPiece, direction, 0)) {
        currentPiece.x += direction;
        draw();
    }
}


// Ускоренное движение вниз
function moveDown() {
    if (!running || paused || gameOver) return;

    if (isValid(currentPiece, 0, 1)) {
        currentPiece.y++;
    } else {
        lockPiece();
    }

    draw();
}


// Быстрое падение
function hardDrop() {
    if (!running || paused || gameOver) return;

    while (isValid(currentPiece, 0, 1)) {
        currentPiece.y++;
    }

    score += 2;
    updateStatistics();

    lockPiece();
}


// Сохранение фигуры (Hold)
function holdPiece() {
    if (!running || paused || gameOver) return;

    // Функция будет добавлена в следующем обновлении.
    statusElement.textContent = "HOLD: СКОРО";
}


// Игровой цикл
function gameLoop(timestamp = 0) {
    if (!running || paused || gameOver) return;

    if (timestamp - lastDrop > dropInterval) {
        moveDown();
        lastDrop = timestamp;
    }

    if (running && !paused && !gameOver) {
        animationId = requestAnimationFrame(gameLoop);
    }
}


// Начало игры
function startGame() {
    if (running && !paused) return;

    if (paused) {
        paused = false;
        hideOverlay();
        statusElement.textContent = "ИГРА ИДЁТ";
        lastDrop = 0;
        animationId = requestAnimationFrame(gameLoop);
        return;
    }

    resetGame();
    running = true;
    statusElement.textContent = "ИГРА ИДЁТ";
    hideOverlay();

    animationId = requestAnimationFrame(gameLoop);
}


// Сброс игры
function resetGame() {
    cancelAnimationFrame(animationId);

    score = 0;
    lines = 0;
    level = 1;
    combo = 0;

    dropInterval = 800;
    running = false;
    paused = false;
    gameOver = false;

    createBoard();

    nextPiece = createPiece();
    currentPiece = createPiece();

    updateStatistics();
    draw();
}


// Пауза
function pauseGame() {
    if (!running || gameOver) return;

    paused = !paused;

    if (paused) {
        cancelAnimationFrame(animationId);

        showOverlay("ПАУЗА", "Нажми «Начать игру», чтобы продолжить");
        statusElement.textContent = "ПАУЗА";
    } else {
        hideOverlay();

        statusElement.textContent = "ИГРА ИДЁТ";
        lastDrop = 0;

        animationId = requestAnimationFrame(gameLoop);
    }
}


// Завершение игры
function endGame() {
    running = false;
    gameOver = true;

    cancelAnimationFrame(animationId);

    showOverlay("ИГРА ОКОНЧЕНА", "Твой счёт: " + score);
    statusElement.textContent = "ИГРА ОКОНЧЕНА";
}


// Показ сообщения
function showOverlay(title, message) {
    overlayTitle.textContent = title;
    overlayText.textContent = message;

    overlay.classList.remove("hidden");
}


// Скрытие сообщения
function hideOverlay() {
    overlay.classList.add("hidden");
}


// Управление клавиатурой
document.addEventListener("keydown", event => {

    if (event.code === "ArrowLeft") {
        event.preventDefault();
        movePiece(-1);
    }

    if (event.code === "ArrowRight") {
        event.preventDefault();
        movePiece(1);
    }

    if (event.code === "ArrowDown") {
        event.preventDefault();
        moveDown();
    }

    if (event.code === "ArrowUp") {
        event.preventDefault();

        if (running && !paused && !gameOver) {
            rotatePiece();
        }
    }

    if (event.code === "Space") {
        event.preventDefault();
        hardDrop();
    }

    if (event.code === "KeyC") {
        holdPiece();
    }

    if (event.code === "Escape") {
        pauseGame();
    }
});


// Обработка кнопок
startButton.addEventListener("click", startGame);

pauseButton.addEventListener("click", pauseGame);

restartButton.addEventListener("click", startGame);


// Первоначальная подготовка
createBoard();

nextPiece = createPiece();
currentPiece = createPiece();

updateStatistics();
draw();

showOverlay("NEON TETRIS", "Нажми «Начать игру»");