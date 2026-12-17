import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeClimbingRope } from "../../gym/AutoMovieArchetypeClimbingRope";

/** Each dimension's unit. */
export const CLIMBING_ROPE_UNITS: Readonly<
  Record<AutoMovieArchetypeClimbingRope.Dimension, AutoMovieModelUnit>
> = {
  anchor: "m",
  length: "m",
  diameter: "m",
  mass: "kg",
};
