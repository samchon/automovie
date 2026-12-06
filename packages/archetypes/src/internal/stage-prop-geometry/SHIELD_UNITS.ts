import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeShield } from "../../weapons/AutoMovieArchetypeShield";

/** Each shield dimension's unit. */
export const SHIELD_UNITS: Readonly<
  Record<AutoMovieArchetypeShield.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  diameter: "m",
  mass: "kg",
};
