import type { IAutoMovieModelSite } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeChessBoard } from "../../models/props/equipment/AutoMovieArchetypeChessBoard";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { CHESS_BOARD } from "./CHESS_BOARD";
import { CHESS_BOARD_FILES } from "./CHESS_BOARD_FILES";
import { CHESS_BOARD_RANKS } from "./CHESS_BOARD_RANKS";

/**
 * A square wooden board resting on its underside, its 64 squares inside a
 * uniform border with `a1` at the `-X`, `-Z` corner.
 */
export function createChessBoardArchetype(
  params: AutoMovieArchetypeChessBoard.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeChessBoard.Affordance,
  AutoMovieArchetypeChessBoard.Dimension
> {
  const { square, border, thickness, mass } = CHESS_BOARD;
  const side: number = 8 * square + 2 * border;
  return readArchetypeOperation(
    AutoMovieArchetype.compile({
      id: params.id ?? "chessBoard",
      name: "chessboard",
      dimensions: {
        family: "chessBoard",
        values: { square, side, mass },
        choices: {},
        bands: {},
        figures: {},
        units: { square: "m", side: "m", mass: "kg" },
      },
      parts: [
        {
          id: "board",
          shape: { type: "box", width: side, height: thickness, depth: side },
          color: "#b58b5a",
        },
      ],
      connections: [
        {
          parent: { part: null },
          child: { part: "board", align: { y: "min" } },
        },
      ],
      sites: [
        {
          id: "top",
          kind: "surface",
          direction: "normal",
          at: { part: "board", align: { y: "max" } },
          materialPart: "board",
          width: side,
          depth: side,
        },
        ...CHESS_BOARD_FILES.flatMap((file, i) =>
          CHESS_BOARD_RANKS.map(
            (
              rank,
              j,
            ): IAutoMovieModelSite<AutoMovieArchetypeChessBoard.Affordance> => ({
              id: `${file}${rank}`,
              kind: "socket",
              at: {
                part: "board",
                align: { x: "min", y: "max", z: "min" },
                offset: {
                  x: border + (i + 0.5) * square,
                  z: border + (j + 0.5) * square,
                },
              },
            }),
          ),
        ),
      ],
      physics: { mass, material: "wood" },
    }),
  );
}
