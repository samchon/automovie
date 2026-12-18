import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSpringboard } from "../../gym/AutoMovieArchetypeSpringboard";

/** Each springboard dimension's unit. */
export const SPRINGBOARD_UNITS: Readonly<
  Record<AutoMovieArchetypeSpringboard.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
};
