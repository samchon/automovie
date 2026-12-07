import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBarrel } from "../../furniture/AutoMovieArchetypeBarrel";

/** Metres for diameter and height, kilograms for empty mass. */
export const BARREL_UNITS: Readonly<
  Record<AutoMovieArchetypeBarrel.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  diameter: "m",
  height: "m",
  mass: "kg",
};
