import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";

/** A rope hung from an overhead anchor, its free end no lower than the floor. */
export function declareClimbingRope(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeClimbingRope.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClimbingRope.Affordance,
  AutoMovieArchetypeClimbingRope.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeClimbingRope.Dimension, number>
  >;
  const { anchor, length, mass } = values;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
    values,
  );
  const top: IAutoMovieModelAnchor = { part: null, offset: { y: anchor } };
  // The free end lies a rope's length below the anchor, or on the floor when
  // the floor is nearer.
  const end: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: top,
      toward: { x: 0, y: -1, z: 0 },
      stop: [{ distance: length, from: top }, { plane: { part: null } }],
    },
  };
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
          radius,
          from: end,
          to: top,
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
        length: { between: [end, top] },
        radius,
      },
    ],
    physics: { mass, material: "fabric" },
  };
}
