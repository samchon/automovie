import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeShot } from "../../sport/AutoMovieArchetypeShot";

/** Each shot dimension's unit. */
export const SHOT_UNITS: Readonly<
  Record<AutoMovieArchetypeShot.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  diameter: "m",
  mass: "kg",
};
