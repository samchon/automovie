import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSled } from "../../gym/AutoMovieArchetypeSled";

/** Each push sled dimension's unit. */
export const SLED_UNITS: Readonly<
  Record<AutoMovieArchetypeSled.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  spacing: "m",
  length: "m",
  width: "m",
  mass: "kg",
};
