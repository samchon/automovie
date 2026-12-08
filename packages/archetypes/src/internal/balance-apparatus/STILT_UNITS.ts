import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStilt } from "../../gym/AutoMovieArchetypeStilt";

/** Each dimension's unit. */
export const STILT_UNITS: Readonly<
  Record<
    AutoMovieArchetypeStilt.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  length: "m",
  mass: "kg",
};
