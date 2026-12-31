import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBoxingGlove } from "../../../../templates/gym/AutoMovieArchetypeBoxingGlove";

/** Each boxing glove dimension's unit. */
export const BOXING_GLOVE_UNITS: Readonly<
  Record<AutoMovieArchetypeBoxingGlove.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  height: "m",
  width: "m",
  cuff: "m",
  mass: "kg",
  cuffShare: "",
  thumb: "m",
  thumbLength: "m",
  swell: "",
  bevel: "",
  knuckles: "",
};
