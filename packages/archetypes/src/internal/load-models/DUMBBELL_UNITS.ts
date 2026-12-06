import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeDumbbell } from "../../gym/AutoMovieArchetypeDumbbell";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const DUMBBELL_UNITS: Readonly<
  Record<
    AutoMovieArchetypeDumbbell.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  handle: "m",
  diameter: "m",
  mass: "kg",
};
