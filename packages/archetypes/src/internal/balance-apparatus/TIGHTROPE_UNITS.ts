import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTightrope } from "../../gym/AutoMovieArchetypeTightrope";

/** Each dimension's unit. */
export const TIGHTROPE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeTightrope.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  span: "m",
  diameter: "m",
  mass: "kg",
};
