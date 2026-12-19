import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";

/** Each cue dimension's unit. */
export const CUE_UNITS: Readonly<
  Record<AutoMovieArchetypeCue.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  butt: "m",
  tip: "m",
  mass: "kg",
};
