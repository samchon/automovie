import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeClimbingRope } from "../../gym/AutoMovieArchetypeClimbingRope";

/** Each dimension's unit. */
export const CLIMBING_ROPE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeClimbingRope.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  anchor: "m",
  length: "m",
  diameter: "m",
  mass: "kg",
};
