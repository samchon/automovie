import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";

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
  const ledge: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.25, powers: { diameter: 1 } }] },
    { diameter },
  );
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    { diameter },
  );
  return {
    id,
    name: `${dimensions.choices.kind}'s discus`,
    dimensions,
    parts: [
      {
        id: "disc",
        color: "#8a8d91",
        shape: { type: "cylinder", radius, height: thickness },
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
        length: ledge,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
