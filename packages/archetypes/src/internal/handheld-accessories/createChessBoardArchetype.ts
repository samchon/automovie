import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeChessBoard } from "../../models/props/equipment/AutoMovieArchetypeChessBoard";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { paintedMark } from "../device-parts/paintedMark";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { CHESS_BOARD_COLORS } from "./CHESS_BOARD_COLORS";
import { CHESS_BOARD_FILES } from "./CHESS_BOARD_FILES";
import { CHESS_BOARD_RANKS } from "./CHESS_BOARD_RANKS";

/**
 * A square wooden board resting on its underside, its 64 squares inside a
 * uniform border with `a1` at the `+X`, `-Z` corner, at the left hand
 * of a White who faces `+Z`.
 */
export function createChessBoardArchetype(
  params: AutoMovieArchetypeChessBoard.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeChessBoard.Affordance,
  Dimension
> {
  const { square, border, thickness, mass } = params;
  const colors = { ...CHESS_BOARD_COLORS, ...params.colors };
  const side = { dimension: "side" } as const;
  const middle = (index: number) => ({
    operator: "+",
    left: { dimension: "border" },
    right: { operator: "*", left: index + 0.5, right: { dimension: "square" } },
  } as const);
  // The first square of the first file is dark, and dark squares touch dark
  // ones by their corners only.
  const field = quantity<Dimension>("square");
  const dark = CHESS_BOARD_FILES.flatMap((file, i) =>
    CHESS_BOARD_RANKS.flatMap((rank, j) =>
      (i + j) % 2 === 0
        ? [
            paintedMark<Dimension>(
              `dark-${file}${rank}`,
              "board",
              "top",
              rectangleOutline<Dimension>(field, field, {
                x: scaled(3.5 - i, field),
                y: scaled(3.5 - j, field),
              }),
              colors.dark,
            ),
          ]
        : [],
    ),
  );
  return {
    type: "model", location: params.location,
    id: params.id ?? "chessBoard",
    name: "chessboard",
    draw: {
      family: "chessBoard",
      fixed: { square, border, thickness, mass },
      laws: {
        side: { operator: "+", left: { operator: "*", left: 8, right: { dimension: "square" } }, right: { operator: "*", left: 2, right: { dimension: "border" } } },
      },
      limits: {
        square: authoredLimit("m", "The squares have a size."),
        border: authoredLimit("m", "Measured border of this specimen."),
        thickness: authoredLimit("m", "Measured thickness of this specimen."),
        mass: authoredLimit("kg", "Measured mass of this specimen."),
      },
      units: { square: "m", side: "m", border: "m", thickness: "m", mass: "kg" },
    },
    parts: [
      {
        id: "board",
        shape: { type: "box", width: side, height: { dimension: "thickness" }, depth: side },
        color: colors.light,
      },
      ...dark.map((mark) => mark.part),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "board", align: { y: "min" } },
      },
      ...dark.map((mark) => mark.connection),
    ],
    sites: touching([
      {
        id: "top",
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
          ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeChessBoard.Affordance>, AutoMovieArchetypeChessBoard.Dimension> => ({
            id: `${file}${rank}`,
            at: {
              part: "board",
              align: { x: "max", y: "max", z: "min" },
              offset: {
                x: { operator: "*", left: -1, right: middle(i) },
                z: middle(j),
              },
            },
          }),
        ),
      ),
    ]),
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}

type Dimension = AutoMovieArchetypeChessBoard.Dimension;
