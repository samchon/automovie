import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeClimbingRope } from "../../gym/AutoMovieArchetypeClimbingRope";

/** A rope hung from an overhead anchor, its free end no lower than the floor. */
export function declareClimbingRope(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeClimbingRope.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClimbingRope.Affordance,
  AutoMovieArchetypeClimbingRope.Dimension
> {
  const { anchor, length, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeClimbingRope.Dimension, number>
  >;
  const hung: number = Math.min(length, anchor);
  return {
    id,
    name: "climbing rope",
    dimensions,
    parts: [
      {
        id: "rope",
        color: "#c9a96e",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null, offset: { y: anchor - hung } },
          to: { part: null, offset: { y: anchor } },
        },
      },
    ],
    sites: [
      {
        id: "line",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "rope",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        length: hung,
        radius: diameter / 2,
      },
    ],
    physics: { mass, material: "fabric" },
  };
}
