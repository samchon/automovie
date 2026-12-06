import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeExerciseMat } from "../../gym/AutoMovieArchetypeExerciseMat";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const EXERCISE_MAT_UNITS: Readonly<
  Record<
    AutoMovieArchetypeExerciseMat.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  width: "m",
  thickness: "m",
  mass: "kg",
};
