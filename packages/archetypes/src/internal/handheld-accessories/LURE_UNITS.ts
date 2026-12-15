import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLure } from "../../props/equipment/AutoMovieArchetypeLure";

/** Each dimension's unit. */
export const LURE_UNITS: Readonly<
  Record<AutoMovieArchetypeLure.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  mass: "kg",
};
