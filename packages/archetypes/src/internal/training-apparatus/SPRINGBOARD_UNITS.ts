import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSpringboard } from "../../gym/AutoMovieArchetypeSpringboard";

/** Each springboard dimension's unit. */
export const SPRINGBOARD_UNITS: Readonly<
  Record<AutoMovieArchetypeSpringboard.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
};
