import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypePullUpBar } from "../../gym/AutoMovieArchetypePullUpBar";

/** Each pull-up bar dimension's unit. */
export const PULL_UP_BAR_UNITS: Readonly<
  Record<AutoMovieArchetypePullUpBar.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  length: "m",
  diameter: "m",
  mass: "kg",
};
