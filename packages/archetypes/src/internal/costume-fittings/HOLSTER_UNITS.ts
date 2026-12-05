import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const HOLSTER_UNITS: Readonly<
  Record<
    AutoMovieArchetypeHolster.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  ride: "m",
  depth: "m",
  length: "m",
  width: "m",
  thickness: "m",
  diameter: "m",
  mass: "kg",
};
