import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeParallelBars } from "../../gym/AutoMovieArchetypeParallelBars";

/** Each parallel bars dimension's unit. */
export const PARALLEL_BARS_UNITS: Readonly<
  Record<
    AutoMovieArchetypeParallelBars.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  length: "m",
  spacing: "m",
  diameter: "m",
  mass: "kg",
};
