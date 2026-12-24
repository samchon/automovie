import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";

/** Each landing mat dimension's unit. */
export const LANDING_MAT_UNITS: Readonly<
  Record<AutoMovieArchetypeLandingMat.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  padLength: "m",
  boxGap: "m",
  mass: "kg",
};
