import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../architecture/structure/AutoMovieArchetypeRoundabout";
import { ROUNDABOUT_DECK } from "./ROUNDABOUT_DECK";

/** The spindle a roundabout's disc turns on, with the ground round it. */
export function declareRoundabout(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeRoundabout.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRoundabout.Affordance,
  AutoMovieArchetypeRoundabout.Dimension
> {
  const { radius, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeRoundabout.Dimension, number>
  >;
  return {
    id,
    name: "roundabout",
    dimensions,
    parts: [
      {
        id: "spindle",
        color: "#555555",
        shape: {
          type: "strut",
          radius: 0.06,
          from: { part: null },
          to: { part: null, offset: { y: height - ROUNDABOUT_DECK } },
        },
      },
    ],
    sites: [
      {
        id: "ground",
        kind: "surface",
        at: { part: null },
        width: 2 * radius + 2,
        depth: 2 * radius + 2,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
