import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBoxingGlove } from "../../gym/AutoMovieArchetypeBoxingGlove";

/** Each boxing glove dimension's unit. */
export const BOXING_GLOVE_UNITS: Readonly<
  Record<AutoMovieArchetypeBoxingGlove.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  height: "m",
  width: "m",
  cuff: "m",
  mass: "kg",
};
