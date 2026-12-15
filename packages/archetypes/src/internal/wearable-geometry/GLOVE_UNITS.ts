import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeGlove } from "../../sport/equipment/AutoMovieArchetypeGlove";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const GLOVE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeGlove.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  width: "m",
  mass: "kg",
};
