import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";

type Dimension = AutoMovieArchetypeMagazine.Dimension;

/** What the lips, the follower and a round need of one another. */
export const LOADED: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { width: 1, flange: -2, wall: -2, roundDiameter: -1 },
    minimum: 0,
    reason: "A round lies between the walls.",
  },
  {
    terms: { depth: 1, curve: -1, wall: -2, roundLength: -1 },
    minimum: 0,
    reason: "A round lies between front and back.",
  },
  {
    terms: { roundLength: 1, noseLength: -1 },
    minimum: 0,
    reason: "A round's nose is a part of its length.",
  },
  {
    terms: {
      length: 0.5,
      followerDrop: -1,
      roundDiameter: -1,
      follower: -1,
      wall: -1,
    },
    minimum: 0,
    reason: "The follower lies in the upper half under the topmost round.",
  },
];
