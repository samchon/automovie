import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeDiscus } from "../../sport/equipment/AutoMovieArchetypeDiscus";

/** A disc lying flat on the floor, its centre thickness throughout. */
export function declareDiscus(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDiscus.Dimension,
    { kind: AutoMovieArchetypeDiscus.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDiscus.Affordance,
  AutoMovieArchetypeDiscus.Dimension
> {
  const { diameter, thickness, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDiscus.Dimension, number>
  >;
  return {
    id,
    name: `${dimensions.choices.kind}'s discus`,
    dimensions,
    parts: [
      {
        id: "disc",
        color: "#8a8d91",
        shape: { type: "cylinder", radius: diameter / 2, height: thickness },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "disc", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: { part: "disc" },
        grip: "hook",
        aperture: thickness,
      },
      {
        id: "rim",
        kind: "ledge",
        at: { part: "disc", align: { y: "max", z: "max" } },
        length: diameter / 4,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
