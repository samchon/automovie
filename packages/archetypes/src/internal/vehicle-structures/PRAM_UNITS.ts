import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypePram } from "../../vehicles/land/AutoMovieArchetypePram";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const PRAM_UNITS: Readonly<
  Record<AutoMovieArchetypePram.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  width: "m",
  handleHeight: "m",
  mass: "kg",
};
