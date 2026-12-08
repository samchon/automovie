import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRunnerSled } from "../../sport/AutoMovieArchetypeRunnerSled";

/** Each runner sled dimension's unit, which any model's figure for it shares. */
export const RUNNER_SLED_UNITS: Readonly<
  Record<
    AutoMovieArchetypeRunnerSled.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
};
