import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeShot } from "../../sport/equipment/AutoMovieArchetypeShot";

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
  return {
    id,
    name: `${dimensions.choices.kind}'s shot`,
    dimensions,
    parts: [
      {
        id: "shot",
        color: "#4a4d52",
        shape: { type: "sphere", radius: diameter / 2 },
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
