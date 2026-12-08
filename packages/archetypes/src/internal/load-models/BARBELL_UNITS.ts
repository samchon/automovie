import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBarbell } from "../../gym/AutoMovieArchetypeBarbell";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BARBELL_UNITS: Readonly<
  Record<AutoMovieArchetypeBarbell.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
  grip: "m",
  load: "kg",
};
