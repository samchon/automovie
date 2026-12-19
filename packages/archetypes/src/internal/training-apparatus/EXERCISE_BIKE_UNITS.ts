import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";

/** Each exercise bike dimension's unit. */
export const EXERCISE_BIKE_UNITS: Readonly<
  Record<AutoMovieArchetypeExerciseBike.Dimension, AutoMovieModelUnit>
> = {
  saddleHeight: "m",
  handlebarHeight: "m",
  handlebarWidth: "m",
  saddleWidth: "m",
  crank: "m",
  mass: "kg",
};
