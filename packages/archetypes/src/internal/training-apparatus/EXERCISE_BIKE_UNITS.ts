import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeExerciseBike } from "../../gym/AutoMovieArchetypeExerciseBike";

/** Each exercise bike dimension's unit. */
export const EXERCISE_BIKE_UNITS: Readonly<
  Record<AutoMovieArchetypeExerciseBike.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  saddleHeight: "m",
  handlebarHeight: "m",
  handlebarWidth: "m",
  saddleWidth: "m",
  crank: "m",
  mass: "kg",
};
