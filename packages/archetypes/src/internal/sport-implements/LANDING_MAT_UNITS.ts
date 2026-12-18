import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLandingMat } from "../../sport/equipment/AutoMovieArchetypeLandingMat";

/** Each landing mat dimension's unit. */
export const LANDING_MAT_UNITS: Readonly<
  Record<AutoMovieArchetypeLandingMat.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
};
