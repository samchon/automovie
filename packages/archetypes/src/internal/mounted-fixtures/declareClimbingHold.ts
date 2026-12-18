import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";

/** A ledge on a wall, gripped by its upper front lip and stood on by its top. */
export function declareClimbingHold(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeClimbingHold.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClimbingHold.Affordance,
  AutoMovieArchetypeClimbingHold.Dimension
> {
  const { width, rise, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeClimbingHold.Dimension, number>
  >;
  return {
    id,
    name: "climbing hold",
    dimensions,
    parts: [
      {
        id: "ledge",
        color: "#1a8a86",
        shape: { type: "box", width, height: rise, depth },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "ledge", align: { y: "min", z: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        grip: "hook",
        at: {
          part: "ledge",
          align: { y: "max", z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        length: width,
      },
      {
        id: "toe",
        kind: "surface",
        at: { part: "ledge", align: { y: "max" } },
        width,
        depth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
