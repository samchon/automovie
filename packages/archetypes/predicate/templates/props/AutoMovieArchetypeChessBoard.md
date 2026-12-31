# src/templates/props/AutoMovieArchetypeChessBoard.ts#AutoMovieArchetypeChessBoard.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeChessBoard.part` delegates directly to `declareChessBoardPart` in `src/internal/templates/chess-board/table-prop-parts/declareChessBoardPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/chess-board/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareChessBoardPart` resolves `square`, `border`, `thickness`, and `kg` via `ownSizes` (preserving `reference.mass` only when all dimensions match reference), builds the wooden `board` box piece with a high-detail `MOULDING` finish profile using symbolic `MEASURE` offsets, and iterates `CHESS_BOARD_FILES` and `CHESS_BOARD_COURSES` to declare 64 rectangular square sites (`a1`–`h8`), the overall `top` site, and 32 drawn-only dark square prints (`printPiece` with `rectangleOutline`, zero mass/contact). `declareObjectPart` assembles the board and sites without joints or controls.

The Model Compiler and geometry/physics engines evaluate box dimensions, moulding finish stations, print extrusions, mass, and square site transforms; no local solving, tolerances, repairs, or stores run in this template. Only the 32 dark squares emit print pieces.

- satisfied: true
