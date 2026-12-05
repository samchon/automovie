import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypePell } from "../../weapons/AutoMovieArchetypePell";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const PELL_UNITS: Readonly<
  Record<AutoMovieArchetypePell.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  diameter: "m",
  mass: "kg",
};
