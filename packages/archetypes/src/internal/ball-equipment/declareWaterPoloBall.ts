import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";

/** A sphere centred on the origin, taken in one hand. */
export function declareWaterPoloBall(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeWaterPoloBall.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWaterPoloBall.Affordance,
  AutoMovieArchetypeWaterPoloBall.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeWaterPoloBall.Dimension, number>
  >;
  const { mass } = values;
  /** A share of the drawn circumference, in metres. */
  const round = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { circumference: 1 } }] },
      values,
    );
  const radius: number = round(1 / (2 * Math.PI));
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
        aperture: round(1 / Math.PI),
      },
      { id: "top", kind: "surface", at: { part: "ball", align: { y: "max" } } },
    ],
    physics: { mass, material: "rubber" },
  };
}
