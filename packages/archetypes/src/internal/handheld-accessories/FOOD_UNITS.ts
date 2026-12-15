import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeFood } from "../../props/household/AutoMovieArchetypeFood";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const FOOD_UNITS: Readonly<
  Record<AutoMovieArchetypeFood.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  width: "m",
  height: "m",
  diameter: "m",
  mass: "kg",
};
