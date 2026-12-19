import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";

/** Each parallel bars dimension's unit. */
export const PARALLEL_BARS_UNITS: Readonly<
  Record<AutoMovieArchetypeParallelBars.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  spacing: "m",
  diameter: "m",
  mass: "kg",
};
