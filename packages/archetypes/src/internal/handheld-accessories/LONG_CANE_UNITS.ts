import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLongCane } from "../../props/equipment/AutoMovieArchetypeLongCane";

/** Each dimension's unit. */
export const LONG_CANE_UNITS: Readonly<
  Record<AutoMovieArchetypeLongCane.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
