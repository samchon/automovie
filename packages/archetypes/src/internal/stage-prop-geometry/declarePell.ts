import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypePell } from "../../weapons/AutoMovieArchetypePell";

/** One upright post on the ground, struck on its `+Z` side. */
export function declarePell(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypePell.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePell.Affordance,
  AutoMovieArchetypePell.Dimension
> {
  const { height, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypePell.Dimension, number>
  >;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
    { diameter },
  );
  return {
    id,
    name: "pell",
    dimensions,
    parts: [
      {
        id: "post",
        color: "#a9825a",
        shape: { type: "cylinder", radius, height },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "post", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "target",
        kind: "surface",
        at: {
          part: "post",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: diameter,
        depth: height,
      },
      { id: "top", kind: "surface", at: { part: "post", align: { y: "max" } } },
    ],
    physics: { mass, material: "wood" },
  };
}
