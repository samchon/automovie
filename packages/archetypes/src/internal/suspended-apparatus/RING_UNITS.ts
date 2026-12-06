import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRing } from "../../gym/AutoMovieArchetypeRing";

/** Each ring dimension's unit. */
export const RING_UNITS: Readonly<
  Record<AutoMovieArchetypeRing.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  size: "m",
  platform: "m",
  topRope: "m",
  mass: "kg",
};
