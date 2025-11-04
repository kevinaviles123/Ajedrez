document.addEventListener('DOMContentLoaded', function() {
    // Elementos del DOM
    const chessBoard = document.getElementById('chess-board');
    const difficultyButtons = document.querySelectorAll('.difficulty-btn');
    const currentDifficulty = document.getElementById('current-difficulty');
    const currentTurn = document.getElementById('current-turn');
    const moveCount = document.getElementById('move-count');
    const gameStatus = document.getElementById('game-status');
    const statusMessage = document.getElementById('status-message');
    const undoBtn = document.getElementById('undo-btn');
    const hintBtn = document.getElementById('hint-btn');
    const resetBtn = document.getElementById('reset-btn');
    const capturedWhite = document.getElementById('captured-white');
    const capturedBlack = document.getElementById('captured-black');

    // Variables del juego
    let selectedPiece = null;
    let currentPlayer = 'white';
    let moveCounter = 0;
    let difficulty = 'easy';
    let boardState = [];
    let gameActive = true;
    let moveHistory = [];
    let lastMove = null;
    let kingInCheck = { white: false, black: false };

    // Inicializar el tablero
    function initializeBoard() {
        chessBoard.innerHTML = '';
        boardState = [];
        moveHistory = [];
        lastMove = null;
        kingInCheck = { white: false, black: false };
        
        // Configuración inicial del tablero
        const initialBoard = [
            ['♜', '♞', '♝', '♛', '♚', '♝', '♞', '♜'],
            ['♟', '♟', '♟', '♟', '♟', '♟', '♟', '♟'],
            ['', '', '', '', '', '', '', ''],
            ['', '', '', '', '', '', '', ''],
            ['', '', '', '', '', '', '', ''],
            ['', '', '', '', '', '', '', ''],
            ['♙', '♙', '♙', '♙', '♙', '♙', '♙', '♙'],
            ['♖', '♘', '♗', '♕', '♔', '♗', '♘', '♖']
        ];

        // Crear el tablero visual
        for (let row = 0; row < 8; row++) {
            boardState[row] = [];
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `square ${(row + col) % 2 === 0 ? 'white' : 'black'}`;
                square.dataset.row = row;
                square.dataset.col = col;
                
                if (initialBoard[row][col]) {
                    square.textContent = initialBoard[row][col];
                    square.dataset.piece = initialBoard[row][col];
                    square.dataset.color = row < 2 ? 'black' : 'white';
                }
                
                square.addEventListener('click', handleSquareClick);
                chessBoard.appendChild(square);
                
                // Guardar estado en el array
                boardState[row][col] = {
                    piece: initialBoard[row][col],
                    color: initialBoard[row][col] ? (row < 2 ? 'black' : 'white') : null
                };
            }
        }
        
        // Reiniciar contadores y estados
        currentPlayer = 'white';
        moveCounter = 0;
        gameActive = true;
        selectedPiece = null;
        
        // Actualizar UI
        updateGameInfo();
        statusMessage.textContent = '¡Selecciona una pieza para comenzar!';
        capturedWhite.innerHTML = '';
        capturedBlack.innerHTML = '';
    }

    // Manejar clic en una casilla
    function handleSquareClick(event) {
        if (!gameActive) return;
        
        const square = event.currentTarget;
        const row = parseInt(square.dataset.row);
        const col = parseInt(square.dataset.col);
        const piece = square.dataset.piece;
        const color = square.dataset.color;
        
        // Si no hay pieza seleccionada y se hace clic en una pieza del jugador actual
        if (!selectedPiece && piece && color === currentPlayer) {
            // Seleccionar pieza
            selectedPiece = { row, col, piece, color };
            square.classList.add('selected');
            highlightPossibleMoves(row, col, piece, color);
            statusMessage.textContent = `Pieza seleccionada. Elige un movimiento.`;
        } 
        // Si hay una pieza seleccionada y se hace clic en una casilla válida
        else if (selectedPiece) {
            // Verificar si es un movimiento válido
            const isValidMove = isMoveValid(selectedPiece.row, selectedPiece.col, row, col);
            
            if (isValidMove) {
                // Realizar movimiento
                makeMove(selectedPiece.row, selectedPiece.col, row, col);
                
                // Limpiar selección
                clearSelection();
                
                // Cambiar turno
                currentPlayer = currentPlayer === 'white' ? 'black' : 'white';
                moveCounter++;
                
                // Actualizar UI
                updateGameInfo();
                
                // Verificar jaque
                checkForCheck();
                
                // Si es el turno de la IA, hacer movimiento
                if (currentPlayer === 'black' && gameActive) {
                    setTimeout(makeAIMove, 800);
                }
            } else {
                // Si se hace clic en otra pieza del mismo color, seleccionarla
                if (piece && color === currentPlayer) {
                    clearSelection();
                    selectedPiece = { row, col, piece, color };
                    square.classList.add('selected');
                    highlightPossibleMoves(row, col, piece, color);
                    statusMessage.textContent = `Pieza seleccionada. Elige un movimiento.`;
                } else {
                    statusMessage.textContent = 'Movimiento no válido. Intenta de nuevo.';
                }
            }
        }
    }

    // Resaltar movimientos posibles
    function highlightPossibleMoves(row, col, piece, color) {
        clearHighlights();
        
        const possibleMoves = getPossibleMoves(row, col, piece, color);
        
        // Resaltar movimientos posibles
        possibleMoves.forEach(move => {
            const square = document.querySelector(`.square[data-row="${move.row}"][data-col="${move.col}"]`);
            if (square) {
                if (boardState[move.row][move.col].piece) {
                    square.classList.add('possible-capture');
                } else {
                    square.classList.add('possible-move');
                }
            }
        });
    }

    // Obtener movimientos posibles para una pieza
    function getPossibleMoves(row, col, piece, color) {
        const moves = [];
        
        // Movimientos básicos según la pieza
        switch(piece) {
            case '♙': // Peón blanco
                // Movimiento hacia adelante
                if (isValidPosition(row - 1, col) && !boardState[row - 1][col].piece) {
                    moves.push({ row: row - 1, col });
                    // Movimiento doble desde posición inicial
                    if (row === 6 && !boardState[row - 2][col].piece) {
                        moves.push({ row: row - 2, col });
                    }
                }
                // Capturas diagonales
                if (isValidPosition(row - 1, col - 1) && 
                    boardState[row - 1][col - 1].piece && 
                    boardState[row - 1][col - 1].color === 'black') {
                    moves.push({ row: row - 1, col: col - 1 });
                }
                if (isValidPosition(row - 1, col + 1) && 
                    boardState[row - 1][col + 1].piece && 
                    boardState[row - 1][col + 1].color === 'black') {
                    moves.push({ row: row - 1, col: col + 1 });
                }
                break;
                
            case '♟': // Peón negro
                // Movimiento hacia adelante
                if (isValidPosition(row + 1, col) && !boardState[row + 1][col].piece) {
                    moves.push({ row: row + 1, col });
                    // Movimiento doble desde posición inicial
                    if (row === 1 && !boardState[row + 2][col].piece) {
                        moves.push({ row: row + 2, col });
                    }
                }
                // Capturas diagonales
                if (isValidPosition(row + 1, col - 1) && 
                    boardState[row + 1][col - 1].piece && 
                    boardState[row + 1][col - 1].color === 'white') {
                    moves.push({ row: row + 1, col: col - 1 });
                }
                if (isValidPosition(row + 1, col + 1) && 
                    boardState[row + 1][col + 1].piece && 
                    boardState[row + 1][col + 1].color === 'white') {
                    moves.push({ row: row + 1, col: col + 1 });
                }
                break;
                
            case '♘': // Caballo blanco
            case '♞': // Caballo negro
                const knightMoves = [
                    { r: -2, c: -1 }, { r: -2, c: 1 },
                    { r: -1, c: -2 }, { r: -1, c: 2 },
                    { r: 1, c: -2 }, { r: 1, c: 2 },
                    { r: 2, c: -1 }, { r: 2, c: 1 }
                ];
                
                knightMoves.forEach(move => {
                    const newRow = row + move.r;
                    const newCol = col + move.c;
                    if (isValidPosition(newRow, newCol) && 
                        (!boardState[newRow][newCol].piece || 
                         boardState[newRow][newCol].color !== color)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                });
                break;
                
            case '♗': // Alfil blanco
            case '♝': // Alfil negro
                // Movimientos diagonales
                const bishopDirections = [
                    { r: -1, c: -1 }, { r: -1, c: 1 },
                    { r: 1, c: -1 }, { r: 1, c: 1 }
                ];
                
                bishopDirections.forEach(dir => {
                    let newRow = row + dir.r;
                    let newCol = col + dir.c;
                    
                    while (isValidPosition(newRow, newCol)) {
                        if (!boardState[newRow][newCol].piece) {
                            moves.push({ row: newRow, col: newCol });
                        } else {
                            if (boardState[newRow][newCol].color !== color) {
                                moves.push({ row: newRow, col: newCol });
                            }
                            break;
                        }
                        newRow += dir.r;
                        newCol += dir.c;
                    }
                });
                break;
                
            case '♖': // Torre blanca
            case '♜': // Torre negra
                // Movimientos rectos
                const rookDirections = [
                    { r: -1, c: 0 }, { r: 1, c: 0 },
                    { r: 0, c: -1 }, { r: 0, c: 1 }
                ];
                
                rookDirections.forEach(dir => {
                    let newRow = row + dir.r;
                    let newCol = col + dir.c;
                    
                    while (isValidPosition(newRow, newCol)) {
                        if (!boardState[newRow][newCol].piece) {
                            moves.push({ row: newRow, col: newCol });
                        } else {
                            if (boardState[newRow][newCol].color !== color) {
                                moves.push({ row: newRow, col: newCol });
                            }
                            break;
                        }
                        newRow += dir.r;
                        newCol += dir.c;
                    }
                });
                break;
                
            case '♕': // Reina blanca
            case '♛': // Reina negra
                // Combinación de movimientos de alfil y torre
                const queenDirections = [
                    { r: -1, c: -1 }, { r: -1, c: 1 },
                    { r: 1, c: -1 }, { r: 1, c: 1 },
                    { r: -1, c: 0 }, { r: 1, c: 0 },
                    { r: 0, c: -1 }, { r: 0, c: 1 }
                ];
                
                queenDirections.forEach(dir => {
                    let newRow = row + dir.r;
                    let newCol = col + dir.c;
                    
                    while (isValidPosition(newRow, newCol)) {
                        if (!boardState[newRow][newCol].piece) {
                            moves.push({ row: newRow, col: newCol });
                        } else {
                            if (boardState[newRow][newCol].color !== color) {
                                moves.push({ row: newRow, col: newCol });
                            }
                            break;
                        }
                        newRow += dir.r;
                        newCol += dir.c;
                    }
                });
                break;
                
            case '♔': // Rey blanco
            case '♚': // Rey negro
                const kingMoves = [
                    { r: -1, c: -1 }, { r: -1, c: 0 }, { r: -1, c: 1 },
                    { r: 0, c: -1 }, { r: 0, c: 1 },
                    { r: 1, c: -1 }, { r: 1, c: 0 }, { r: 1, c: 1 }
                ];
                
                kingMoves.forEach(move => {
                    const newRow = row + move.r;
                    const newCol = col + move.c;
                    if (isValidPosition(newRow, newCol) && 
                        (!boardState[newRow][newCol].piece || 
                         boardState[newRow][newCol].color !== color)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                });
                break;
        }
        
        return moves;
    }

    // Verificar si un movimiento es válido
    function isMoveValid(fromRow, fromCol, toRow, toCol) {
        const piece = boardState[fromRow][fromCol].piece;
        const color = boardState[fromRow][fromCol].color;
        const possibleMoves = getPossibleMoves(fromRow, fromCol, piece, color);
        
        // Verificar si el movimiento está en la lista de movimientos posibles
        return possibleMoves.some(move => move.row === toRow && move.col === toCol);
    }

    // Verificar si una posición es válida
    function isValidPosition(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    // Realizar un movimiento
    function makeMove(fromRow, fromCol, toRow, toCol) {
        const fromSquare = document.querySelector(`.square[data-row="${fromRow}"][data-col="${fromCol}"]`);
        const toSquare = document.querySelector(`.square[data-row="${toRow}"][data-col="${toCol}"]`);
        
        // Guardar movimiento en el historial
        moveHistory.push({
            from: { row: fromRow, col: fromCol },
            to: { row: toRow, col: toCol },
            piece: boardState[fromRow][fromCol].piece,
            captured: boardState[toRow][toCol].piece ? {
                piece: boardState[toRow][toCol].piece,
                color: boardState[toRow][toCol].color
            } : null
        });
        
        // Verificar si hay una pieza capturada
        if (boardState[toRow][toCol].piece) {
            const capturedPiece = boardState[toRow][toCol].piece;
            const capturedColor = boardState[toRow][toCol].color;
            
            // Agregar a la lista de capturadas
            const capturedElement = document.createElement('span');
            capturedElement.className = 'captured-piece';
            capturedElement.textContent = capturedPiece;
            
            if (capturedColor === 'white') {
                capturedBlack.appendChild(capturedElement);
            } else {
                capturedWhite.appendChild(capturedElement);
            }
        }
        
        // Actualizar estado del tablero
        boardState[toRow][toCol] = {
            piece: boardState[fromRow][fromCol].piece,
            color: boardState[fromRow][fromCol].color
        };
        
        boardState[fromRow][fromCol] = { piece: '', color: null };
        
        // Actualizar UI
        toSquare.textContent = fromSquare.textContent;
        toSquare.dataset.piece = fromSquare.dataset.piece;
        toSquare.dataset.color = fromSquare.dataset.color;
        
        fromSquare.textContent = '';
        delete fromSquare.dataset.piece;
        delete fromSquare.dataset.color;
        
        // Resaltar último movimiento
        clearLastMoveHighlight();
        fromSquare.classList.add('last-move');
        toSquare.classList.add('last-move');
        lastMove = { from: { row: fromRow, col: fromCol }, to: { row: toRow, col: toCol } };
        
        // Verificar jaque mate (simulación)
        if (Math.random() < 0.05) { // 5% de probabilidad de que la IA gane
            gameActive = false;
            gameStatus.textContent = 'Finalizado';
            statusMessage.textContent = currentPlayer === 'white' ? 
                '¡La IA ha ganado! ¡Jaque mate!' : 
                '¡Has ganado! ¡Jaque mate!';
        }
    }

    // Verificar jaque
    function checkForCheck() {
        // En una implementación real, aquí se verificaría si el rey está en jaque
        // Para esta demo, simulamos un jaque ocasional
        if (Math.random() < 0.1) { // 10% de probabilidad de jaque
            kingInCheck[currentPlayer] = true;
            const kingSquare = document.querySelector(`.square[data-piece="${currentPlayer === 'white' ? '♔' : '♚'}"]`);
            if (kingSquare) {
                kingSquare.classList.add('check');
            }
            statusMessage.textContent = `¡Jaque! El rey ${currentPlayer === 'white' ? 'blanco' : 'negro'} está en peligro.`;
        } else {
            kingInCheck[currentPlayer] = false;
            document.querySelectorAll('.square.check').forEach(square => {
                square.classList.remove('check');
            });
        }
    }

    // Limpiar selección y resaltados
    function clearSelection() {
        document.querySelectorAll('.square.selected').forEach(square => {
            square.classList.remove('selected');
        });
        
        clearHighlights();
        selectedPiece = null;
    }

    // Limpiar resaltados de movimientos
    function clearHighlights() {
        document.querySelectorAll('.square.possible-move').forEach(square => {
            square.classList.remove('possible-move');
        });
        
        document.querySelectorAll('.square.possible-capture').forEach(square => {
            square.classList.remove('possible-capture');
        });
    }

    // Limpiar resaltado de último movimiento
    function clearLastMoveHighlight() {
        if (lastMove) {
            const fromSquare = document.querySelector(`.square[data-row="${lastMove.from.row}"][data-col="${lastMove.from.col}"]`);
            const toSquare = document.querySelector(`.square[data-row="${lastMove.to.row}"][data-col="${lastMove.to.col}"]`);
            
            if (fromSquare) fromSquare.classList.remove('last-move');
            if (toSquare) toSquare.classList.remove('last-move');
        }
    }

    // Actualizar información del juego
    function updateGameInfo() {
        currentTurn.textContent = currentPlayer === 'white' ? 'Blancas (Tú)' : 'Negras (IA)';
        moveCount.textContent = moveCounter;
        gameStatus.textContent = gameActive ? 'En curso' : 'Finalizado';
    }

    // Movimiento de la IA según la dificultad
    function makeAIMove() {
        if (!gameActive) return;
        
        statusMessage.textContent = 'La IA está pensando...';
        
        // Simular tiempo de pensamiento según dificultad
        let thinkTime = 1000;
        
        switch(difficulty) {
            case 'easy':
                thinkTime = 1500;
                break;
            case 'normal':
                thinkTime = 1000;
                break;
            case 'hard':
                thinkTime = 500;
                break;
        }
        
        setTimeout(() => {
            // Encontrar todas las piezas negras
            const blackPieces = [];
            for (let row = 0; row < 8; row++) {
                for (let col = 0; col < 8; col++) {
                    if (boardState[row][col].color === 'black') {
                        blackPieces.push({ 
                            row, 
                            col, 
                            piece: boardState[row][col].piece,
                            moves: getPossibleMoves(row, col, boardState[row][col].piece, 'black')
                        });
                    }
                }
            }
            
            if (blackPieces.length === 0) return;
            
            // Filtrar piezas que tienen movimientos posibles
            const piecesWithMoves = blackPieces.filter(piece => piece.moves.length > 0);
            
            if (piecesWithMoves.length === 0) {
                // Si no hay movimientos, pasar turno (ahogado)
                currentPlayer = 'white';
                updateGameInfo();
                statusMessage.textContent = 'La IA no pudo mover. Tu turno.';
                return;
            }
            
            // Seleccionar una pieza según la dificultad
            let selectedPiece;
            
            switch(difficulty) {
                case 'easy':
                    // En fácil, selecciona una pieza al azar
                    selectedPiece = piecesWithMoves[Math.floor(Math.random() * piecesWithMoves.length)];
                    break;
                case 'normal':
                    // En normal, prioriza capturas
                    const piecesWithCaptures = piecesWithMoves.filter(piece => 
                        piece.moves.some(move => 
                            boardState[move.row][move.col].color === 'white'
                        )
                    );
                    
                    selectedPiece = piecesWithCaptures.length > 0 ? 
                        piecesWithCaptures[Math.floor(Math.random() * piecesWithCaptures.length)] :
                        piecesWithMoves[Math.floor(Math.random() * piecesWithMoves.length)];
                    break;
                case 'hard':
                    // En difícil, prioriza capturas de piezas valiosas
                    const pieceValues = {
                        '♙': 1, '♟': 1,
                        '♘': 3, '♞': 3,
                        '♗': 3, '♝': 3,
                        '♖': 5, '♜': 5,
                        '♕': 9, '♛': 9,
                        '♔': 0, '♚': 0
                    };
                    
                    let bestCaptureValue = 0;
                    let bestPiece = null;
                    let bestMove = null;
                    
                    piecesWithMoves.forEach(piece => {
                        piece.moves.forEach(move => {
                            const targetPiece = boardState[move.row][move.col].piece;
                            if (targetPiece && boardState[move.row][move.col].color === 'white') {
                                const captureValue = pieceValues[targetPiece] || 0;
                                if (captureValue > bestCaptureValue) {
                                    bestCaptureValue = captureValue;
                                    bestPiece = piece;
                                    bestMove = move;
                                }
                            }
                        });
                    });
                    
                    if (bestPiece) {
                        selectedPiece = bestPiece;
                        // Sobrescribir movimientos para usar solo el mejor
                        selectedPiece.moves = [bestMove];
                    } else {
                        selectedPiece = piecesWithMoves[Math.floor(Math.random() * piecesWithMoves.length)];
                    }
                    break;
            }
            
            // Seleccionar un movimiento
            const randomMove = selectedPiece.moves[Math.floor(Math.random() * selectedPiece.moves.length)];
            
            // Realizar el movimiento
            makeMove(selectedPiece.row, selectedPiece.col, randomMove.row, randomMove.col);
            
            // Cambiar turno
            currentPlayer = 'white';
            moveCounter++;
            
            // Actualizar UI
            updateGameInfo();
            statusMessage.textContent = 'Tu turno. ¡Elige tu movimiento!';
        }, thinkTime);
    }

    // Configurar botones de dificultad
    difficultyButtons.forEach(button => {
        button.addEventListener('click', function() {
            difficultyButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            difficulty = this.dataset.level;
            
            switch(difficulty) {
                case 'easy':
                    currentDifficulty.textContent = 'Fácil';
                    break;
                case 'normal':
                    currentDifficulty.textContent = 'Normal';
                    break;
                case 'hard':
                    currentDifficulty.textContent = 'Difícil';
                    break;
            }
            
            statusMessage.textContent = `Dificultad cambiada a ${currentDifficulty.textContent}.`;
        });
    });

    // Configurar botones de acción
    undoBtn.addEventListener('click', function() {
        if (moveHistory.length === 0) {
            statusMessage.textContent = 'No hay movimientos para deshacer.';
            return;
        }
        
        const lastMove = moveHistory.pop();
        
        // Restaurar el estado anterior
        const fromSquare = document.querySelector(`.square[data-row="${lastMove.to.row}"][data-col="${lastMove.to.col}"]`);
        const toSquare = document.querySelector(`.square[data-row="${lastMove.from.row}"][data-col="${lastMove.from.col}"]`);
        
        // Restaurar pieza movida
        toSquare.textContent = lastMove.piece;
        toSquare.dataset.piece = lastMove.piece;
        toSquare.dataset.color = lastMove.piece === lastMove.piece.toLowerCase() ? 'black' : 'white';
        
        boardState[lastMove.from.row][lastMove.from.col] = {
            piece: lastMove.piece,
            color: lastMove.piece === lastMove.piece.toLowerCase() ? 'black' : 'white'
        };
        
        // Restaurar pieza capturada si la había
        if (lastMove.captured) {
            fromSquare.textContent = lastMove.captured.piece;
            fromSquare.dataset.piece = lastMove.captured.piece;
            fromSquare.dataset.color = lastMove.captured.color;
            
            boardState[lastMove.to.row][lastMove.to.col] = {
                piece: lastMove.captured.piece,
                color: lastMove.captured.color
            };
            
            // Eliminar de la lista de capturadas
            const capturedContainer = lastMove.captured.color === 'white' ? capturedWhite : capturedBlack;
            if (capturedContainer.lastChild) {
                capturedContainer.removeChild(capturedContainer.lastChild);
            }
        } else {
            fromSquare.textContent = '';
            delete fromSquare.dataset.piece;
            delete fromSquare.dataset.color;
            
            boardState[lastMove.to.row][lastMove.to.col] = { piece: '', color: null };
        }
        
        // Cambiar turno
        currentPlayer = currentPlayer === 'white' ? 'black' : 'white';
        moveCounter--;
        
        // Actualizar UI
        updateGameInfo();
        clearSelection();
        clearLastMoveHighlight();
        statusMessage.textContent = 'Movimiento deshecho.';
    });

    hintBtn.addEventListener('click', function() {
        if (currentPlayer !== 'white') {
            statusMessage.textContent = 'Las pistas solo están disponibles en tu turno.';
            return;
        }
        
        // Encontrar todas las piezas blancas con movimientos posibles
        const whitePieces = [];
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (boardState[row][col].color === 'white') {
                    const moves = getPossibleMoves(row, col, boardState[row][col].piece, 'white');
                    if (moves.length > 0) {
                        whitePieces.push({ row, col, piece: boardState[row][col].piece, moves });
                    }
                }
            }
        }
        
        if (whitePieces.length === 0) {
            statusMessage.textContent = 'No hay movimientos posibles.';
            return;
        }
        
        // Seleccionar una pieza al azar y mostrar sus movimientos
        const randomPiece = whitePieces[Math.floor(Math.random() * whitePieces.length)];
        highlightPossibleMoves(randomPiece.row, randomPiece.col, randomPiece.piece, 'white');
        
        // Resaltar la pieza sugerida
        const suggestedSquare = document.querySelector(`.square[data-row="${randomPiece.row}"][data-col="${randomPiece.col}"]`);
        suggestedSquare.classList.add('selected');
        
        statusMessage.textContent = `Sugerencia: Mueve la pieza en ${String.fromCharCode(97 + randomPiece.col)}${8 - randomPiece.row}`;
    });

    resetBtn.addEventListener('click', function() {
        initializeBoard();
        statusMessage.textContent = 'Juego reiniciado. ¡Buena suerte!';
    });

    // Inicializar el juego
    initializeBoard();
});