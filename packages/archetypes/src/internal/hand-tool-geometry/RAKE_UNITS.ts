import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRake } from "../../props/tool/AutoMovieArchetypeRake";

/** Each rake dimension's unit. */
export const RAKE_UNITS: Readonly<
  Record<AutoMovieArchetypeRake.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  width: "m",
  mass: "kg",
};
