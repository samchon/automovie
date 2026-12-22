import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { boxPart } from "../device-parts/boxPart";
import { mul } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;

/** A rigid card lying flat, its long side along `+X`. */
export function declareKeycard(
  params: AutoMovieArchetypeAccessHardware.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessHardware.Affordance,
  Dimension
> {
  const cardWidth = { dimension: "cardWidth" } as const;
  const cardHeight = { dimension: "cardHeight" } as const;
  const cardThickness = { dimension: "cardThickness" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "keycard",
    name: "keycard",
    draw,
    stands: true,
    parts: [boxPart("card", cardWidth, cardThickness, cardHeight, "#e8e8e8")],
    sites: [
      {
        id: "pinch",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "card",
          align: { x: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: cardThickness,
        length: cardHeight,
      },
      {
        id: "tapFace",
        kind: "surface",
        direction: "normal",
        at: {
          part: "card",
          align: { y: "max" },
          offset: { x: mul(0.2, cardWidth) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: mul(0.5, cardWidth),
        depth: cardHeight,
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
