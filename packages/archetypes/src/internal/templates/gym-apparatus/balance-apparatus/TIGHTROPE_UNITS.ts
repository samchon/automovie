import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTightrope } from "../../../../templates/gym/AutoMovieArchetypeTightrope";

/** Each dimension's unit. */
export const TIGHTROPE_UNITS: Readonly<
  Record<AutoMovieArchetypeTightrope.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  span: "m",
  diameter: "m",
  postRadius: "m",
  overhang: "m",
  mass: "kg",
  sag: "m",
};
