import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeMedal } from "../../props/equipment/AutoMovieArchetypeMedal";

/** Each dimension's unit, which its band shares. */
export const MEDAL_UNITS: Readonly<
  Record<AutoMovieArchetypeMedal.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  diameter: "m",
  ribbon: "m",
  mass: "kg",
};
