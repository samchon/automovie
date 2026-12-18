import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStilt } from "../../gym/AutoMovieArchetypeStilt";

/** Each dimension's unit. */
export const STILT_UNITS: Readonly<
  Record<AutoMovieArchetypeStilt.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  mass: "kg",
};
