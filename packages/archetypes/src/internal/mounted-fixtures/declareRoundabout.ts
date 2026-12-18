import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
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
  // The spindle ends under the deck; the ground square runs 1 m past the rim.
  const top: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { height: 1 } },
        { factor: -ROUNDABOUT_DECK },
      ],
    },
    { height },
  );
  const side: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 2, powers: { radius: 1 } }, { factor: 2 }] },
    { radius },
  );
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
          to: { part: null, offset: { y: top } },
        },
      },
    ],
    sites: [
      {
        id: "ground",
        kind: "surface",
        at: { part: null },
        width: side,
        depth: side,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
