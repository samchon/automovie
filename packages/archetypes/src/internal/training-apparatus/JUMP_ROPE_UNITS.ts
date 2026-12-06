import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";

/** Each skipping rope dimension's unit. */
export const JUMP_ROPE_UNITS: Readonly<
  Record<AutoMovieArchetypeJumpRope.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  handleLength: "m",
  gripDiameter: "m",
  mass: "kg",
};
