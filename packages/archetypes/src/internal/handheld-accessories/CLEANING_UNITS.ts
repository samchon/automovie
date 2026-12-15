import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCleaning } from "../../props/household/AutoMovieArchetypeCleaning";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const CLEANING_UNITS: Readonly<
  Record<AutoMovieArchetypeCleaning.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  length: "m",
  thickness: "m",
  mass: "kg",
};
