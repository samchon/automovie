import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloBall } from "../../sport/equipment/AutoMovieArchetypeWaterPoloBall";

/** A sphere centred on the origin, taken in one hand. */
export function declareWaterPoloBall(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeWaterPoloBall.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWaterPoloBall.Affordance,
  AutoMovieArchetypeWaterPoloBall.Dimension
> {
  const { circumference, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeWaterPoloBall.Dimension, number>
  >;
  const radius: number = circumference / (2 * Math.PI);
  return {
    id,
    name: "water polo ball",
    dimensions,
    parts: [
      { id: "ball", color: "#edc93b", shape: { type: "sphere", radius } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "ball" },
        grip: "power",
        aperture: 2 * radius,
      },
      { id: "top", kind: "surface", at: { part: "ball", align: { y: "max" } } },
    ],
    physics: { mass, material: "rubber" },
  };
}
