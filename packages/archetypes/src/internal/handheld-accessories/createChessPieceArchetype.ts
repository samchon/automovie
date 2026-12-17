import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeChessPiece } from "../../props/equipment/AutoMovieArchetypeChessPiece";
import { CHESS_PIECE_BASE } from "./CHESS_PIECE_BASE";
import { CHESS_PIECE_HEIGHTS } from "./CHESS_PIECE_HEIGHTS";
import { CHESS_PIECE_MASS_PER_HEIGHT } from "./CHESS_PIECE_MASS_PER_HEIGHT";

/** The contrasting finishes of the two sides. */
const COLORS: Readonly<Record<AutoMovieArchetypeChessPiece.Side, string>> = {
  white: "#efe4cf",
  black: "#2b2622",
};

/** A wooden chess piece standing on its base: a foot, a stem and a round head. */
export function createChessPieceArchetype(
  params: AutoMovieArchetypeChessPiece.IParams,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeChessPiece.Affordance,
  AutoMovieArchetypeChessPiece.Dimension
> {
  const option = (
    kind: AutoMovieArchetypeChessPiece.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeChessPiece.Dimension> => {
    const height: number = CHESS_PIECE_HEIGHTS[kind];
    return {
      figures: {
        height,
        base: CHESS_PIECE_BASE * height,
        mass: CHESS_PIECE_MASS_PER_HEIGHT * height,
      },
    };
  };
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeChessPiece.Dimension,
    {
      kind: AutoMovieArchetypeChessPiece.Kind;
      side: AutoMovieArchetypeChessPiece.Side;
    }
  >({
    family: "chessPiece",
    units: { height: "m", base: "m", mass: "kg" },
    choices: {
      kind: {
        value: params.kind,
        options: {
          king: option("king"),
          queen: option("queen"),
          bishop: option("bishop"),
          knight: option("knight"),
          rook: option("rook"),
          pawn: option("pawn"),
        },
      },
      side: { value: params.side ?? "white", options: { white: {}, black: {} } },
    },
  });
  if (!dimensions.success) return dimensions;
  const { kind, side } = dimensions.value.choices;
  const { height, base, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeChessPiece.Dimension, number>
  >;
  const color: string = COLORS[side];
  return AutoMovieArchetype.compile({
    id: params.id ?? "chessPiece",
    name: `${side} ${kind}`,
    dimensions: dimensions.value,
    parts: [
      {
        id: "base",
        shape: { type: "cylinder", radius: base / 2, height: 0.15 * height },
        color,
      },
      {
        id: "body",
        shape: { type: "cylinder", radius: base / 4, height: 0.65 * height },
        color,
      },
      { id: "head", shape: { type: "sphere", radius: 0.1 * height }, color },
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "body", align: { y: "min" } },
      },
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "head", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: null, offset: { y: 0.85 * height } },
        grip: "precision",
        aperture: base / 2,
        length: 0.3 * height,
      },
      { id: "base", kind: "socket", at: { part: null } },
    ],
    physics: { mass, material: "wood" },
  });
}
