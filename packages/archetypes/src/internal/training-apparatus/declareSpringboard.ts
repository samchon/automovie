import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";

/** A board on the floor that a vaulter takes off from with both feet. */
export function declareSpringboard(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeSpringboard.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpringboard.Affordance,
  AutoMovieArchetypeSpringboard.Dimension
> {
  const { length, width, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSpringboard.Dimension, number>
  >;
  return {
    id,
    name: "springboard",
    dimensions,
    parts: [
      {
        id: "board",
        color: "#c9b48a",
        shape: { type: "box", width, height, depth: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "board", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "board", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
