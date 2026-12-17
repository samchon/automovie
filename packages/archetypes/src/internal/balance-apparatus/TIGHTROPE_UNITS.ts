import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTightrope } from "../../gym/AutoMovieArchetypeTightrope";

/** Each dimension's unit. */
export const TIGHTROPE_UNITS: Readonly<
  Record<AutoMovieArchetypeTightrope.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  span: "m",
  diameter: "m",
  mass: "kg",
};
