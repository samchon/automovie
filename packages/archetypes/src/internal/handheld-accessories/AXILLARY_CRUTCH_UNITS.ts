import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeAxillaryCrutch } from "../../props/AutoMovieArchetypeAxillaryCrutch";

/** Each dimension's unit. */
export const AXILLARY_CRUTCH_UNITS: Readonly<
  Record<AutoMovieArchetypeAxillaryCrutch.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
