import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeChessPiece } from "../../models/props/equipment/AutoMovieArchetypeChessPiece";
import { CHESS_PIECE_BASE } from "./CHESS_PIECE_BASE";
import { CHESS_PIECE_HEIGHTS } from "./CHESS_PIECE_HEIGHTS";

/** The contrasting finishes of the two sides. */
const COLORS: Readonly<Record<AutoMovieArchetypeChessPiece.Side, string>> = {
  white: "#efe4cf",
  black: "#2b2622",
};

/** A wooden chess piece standing on its base: a foot, a stem and a round head. */
export function createChessPieceArchetype(
  params: AutoMovieArchetypeChessPiece.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeChessPiece.Affordance,
  AutoMovieArchetypeChessPiece.Dimension
> {
  const { kind, side = "white", location, mass } = params;
  const option = (piece: AutoMovieArchetypeChessPiece.Kind): IAutoMovieModelOption<AutoMovieArchetypeChessPiece.Dimension> => {
    const height = CHESS_PIECE_HEIGHTS[piece];
    return { figures: { height, base: CHESS_PIECE_BASE * height } };
  };
  const color = COLORS[side];
  const tall = (share: number) => ({ operator: "*", left: share, right: { dimension: "height" } } as const);
  const wide = (share: number) => ({ operator: "*", left: share, right: { dimension: "base" } } as const);
  return {
    type: "model", id: params.id ?? "chessPiece", location,
    name: `${side} ${kind}`,
    draw: {
      family: "chessPiece",
      units: { height: "m", base: "m", mass: "kg" },
      fixed: { mass },
      limits: {
        mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Weighed piece including ballast." },
      },
      choices: {
        kind: {
          value: kind,
          options: {
            king: option("king"), queen: option("queen"), bishop: option("bishop"),
            knight: option("knight"), rook: option("rook"), pawn: option("pawn"),
          },
        },
        side: { value: side, options: { white: {}, black: {} } },
      },
    },
    parts: [
      {
        id: "base",
        shape: { type: "cylinder", radius: wide(0.5), height: tall(0.15) },
        color,
      },
      {
        id: "body",
        shape: { type: "cylinder", radius: wide(0.25), height: tall(0.65) },
        color,
      },
      { id: "head", shape: { type: "sphere", radius: tall(0.1) }, color },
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
        at: { part: "body", align: { y: { share: 0.75 } }, facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } } },
        grip: "precision",
        aperture: wide(0.5),
        length: tall(0.3),
      },
      { id: "base", kind: "socket", at: { part: null } },
    ],
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
