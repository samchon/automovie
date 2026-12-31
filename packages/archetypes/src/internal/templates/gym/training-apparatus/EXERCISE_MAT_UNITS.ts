import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeExerciseMat } from "../../../../templates/gym/AutoMovieArchetypeExerciseMat";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const EXERCISE_MAT_UNITS: Readonly<
  Record<AutoMovieArchetypeExerciseMat.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  thickness: "m",
  mass: "kg",
  roll: "m",
  core: "m",
};
