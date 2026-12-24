import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeChessBoard } from "../../models/props/equipment/AutoMovieArchetypeChessBoard";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { paintedMark } from "../device-parts/paintedMark";
import { rectangleOutline } from "../device-parts/rectangleOutline";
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
              "#7a4a2a",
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
        square: { required: true, minimum: 0.05, maximum: 0.06, unit: "m", source: "FIDE Standards of Chess Equipment, section 3.3, through February 2026." },
        border: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured border of this specimen." },
        thickness: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured thickness of this specimen." },
        mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of this specimen." },
      },
      units: { square: "m", side: "m", border: "m", thickness: "m", mass: "kg" },
    },
    parts: [
      {
        id: "board",
        shape: { type: "box", width: side, height: { dimension: "thickness" }, depth: side },
        color: "#d9b988",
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
          ): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeChessBoard.Affordance>, AutoMovieArchetypeChessBoard.Dimension> => ({
            id: `${file}${rank}`,
            kind: "socket",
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
