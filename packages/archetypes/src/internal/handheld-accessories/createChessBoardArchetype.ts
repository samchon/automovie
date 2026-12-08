import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeChessBoard } from "../../props/AutoMovieArchetypeChessBoard";
import { CHESS_BOARD } from "./CHESS_BOARD";
import { CHESS_BOARD_FILES } from "./CHESS_BOARD_FILES";
import { CHESS_BOARD_RANKS } from "./CHESS_BOARD_RANKS";

/** Build a 0.48 metre square wooden board with its lower centre at the origin. */
export function createChessBoardArchetype(
  params: AutoMovieArchetypeChessBoard.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeChessBoard.Affordance,
  AutoMovieArchetypeChessBoard.Dimension
> {
  const side: number = 8 * CHESS_BOARD.square + 2 * CHESS_BOARD.border;
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeChessBoard.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "chessBoard",
      { square: "m", side: "m", mass: "kg" },
      undefined,
    );
  draw.derive("square", CHESS_BOARD.square);
  draw.derive("side", side);
  draw.derive("mass", CHESS_BOARD.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeChessBoard.Affordance,
    AutoMovieArchetypeChessBoard.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? "chessBoard",
    name: "chessboard",
    material: "wood",
    draw,
  });
  builder.box(
    "board",
    AutoMovieEngineVector3.create(side, CHESS_BOARD.thickness, side),
    AutoMovieEngineVector3.create(0, CHESS_BOARD.thickness / 2, 0),
    { color: "#b58b5a" },
  );
  builder.affordance({
    id: "top",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, CHESS_BOARD.thickness, 0),
    ),
    extent: null,
    materialPart: "board",
    width: side,
    depth: side,
  });
  CHESS_BOARD_FILES.forEach(
    (file: AutoMovieArchetypeChessBoard.File, i: number): void =>
      CHESS_BOARD_RANKS.forEach(
        (rank: AutoMovieArchetypeChessBoard.Rank, j: number): void => {
          builder.affordance({
            id: `${file}${rank}`,
            kind: "socket",
            frame: AutoMovieArchetypeFrame.upright(
              AutoMovieEngineVector3.create(
                (i - 3.5) * CHESS_BOARD.square,
                CHESS_BOARD.thickness,
                (j - 3.5) * CHESS_BOARD.square,
              ),
            ),
            extent: null,
          });
        },
      ),
  );
  return builder.build(CHESS_BOARD.mass);
}
