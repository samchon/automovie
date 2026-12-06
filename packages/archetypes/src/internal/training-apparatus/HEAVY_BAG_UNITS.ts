import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeHeavyBag } from "../../gym/AutoMovieArchetypeHeavyBag";

/** Each heavy bag dimension's unit. */
export const HEAVY_BAG_UNITS: Readonly<
  Record<AutoMovieArchetypeHeavyBag.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  diameter: "m",
  mass: "kg",
};
