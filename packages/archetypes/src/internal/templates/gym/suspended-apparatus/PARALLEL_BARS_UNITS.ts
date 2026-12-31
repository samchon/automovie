import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeParallelBars } from "../../../../templates/gym/AutoMovieArchetypeParallelBars";

/** Each parallel bars dimension's unit. */
export const PARALLEL_BARS_UNITS: Readonly<
  Record<AutoMovieArchetypeParallelBars.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  top: "m",
  rise: "m",
  posts: "m",
  upright: "m",
  length: "m",
  spacing: "m",
  diameter: "m",
  mass: "kg",
  girder: "m",
  foot: "m",
  sag: "m",
};
