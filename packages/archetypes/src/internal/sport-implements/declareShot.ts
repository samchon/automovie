import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";

/** An iron ball resting on the floor. */
export function declareShot(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeShot.Dimension,
    { kind: AutoMovieArchetypeShot.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShot.Affordance,
  AutoMovieArchetypeShot.Dimension
> {
  const { diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeShot.Dimension, number>
  >;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    { diameter },
  );
  return {
    id,
    name: `${dimensions.choices.kind}'s shot`,
    dimensions,
    parts: [
      {
        id: "shot",
        color: "#4a4d52",
        shape: { type: "sphere", radius },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "shot", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "shot" },
        grip: "power",
        aperture: diameter,
      },
    ],
    physics: { mass, material: "iron" },
  };
}
