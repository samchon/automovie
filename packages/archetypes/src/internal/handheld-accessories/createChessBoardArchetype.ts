import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelSite } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeChessBoard } from "../../models/props/equipment/AutoMovieArchetypeChessBoard";
import { combine } from "../model-laws/combine";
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
  const side: number = combine([8, square], [2, border]);
  /** The middle of the `index`th square from the `-X` or `-Z` edge. */
  const middle = (index: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { border: 1 } },
          { factor: 1, powers: { index: 1, square: 1 } },
          { factor: 0.5, powers: { square: 1 } },
        ],
      },
      { border, index, square },
    );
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
                  x: middle(i),
                  z: middle(j),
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
