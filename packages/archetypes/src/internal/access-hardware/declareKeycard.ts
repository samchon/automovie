import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { cardPart } from "../device-parts/cardPart";
import { placeAt } from "../device-parts/placeAt";

/** A rigid card lying flat, its long side along `+X`. */
export function declareKeycard(
  params: AutoMovieArchetypeAccessHardware.IParams,
  build: AutoMovieArchetypeAccessHardware.IBuild,
  colors: typeof AutoMovieArchetypeAccessHardware.COLORS,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessHardware.Affordance,
  Dimension
> {
  const cardWidth = quantity<Dimension>("cardWidth");
  const cardHeight = quantity<Dimension>("cardHeight");
  const cardThickness = quantity<Dimension>("cardThickness");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "keycard",
    name: "keycard",
    draw,
    stands: true,
    parts: [
      cardPart(
        "card",
        cardWidth,
        cardHeight,
        cardThickness,
        build.cardCorner,
        colors.card,
      ),
    ],
    connections: [
      placeAt("card", { y: scaled(0.5, cardThickness) }, undefined, { x: 90 }),
    ],
    sites: touching([
      {
        id: "pinch",
        symmetry: "none",
        at: {
          part: "card",
          align: { x: "min" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: cardThickness,
        length: scaled(build.cardPinch, cardHeight),
      },
      {
        id: "tapFace",
        at: {
          part: "card",
          align: { z: "min" },
          axes: "model",
          offset: { x: scaled(build.cardTap, cardWidth) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: scaled(0.5, cardWidth),
        depth: cardHeight,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;
