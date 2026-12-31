import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBall } from "../../../../templates/gym/AutoMovieArchetypeExerciseBall";

/** The unit of each dimension of an exercise ball. */
export const EXERCISE_BALL_UNITS: Readonly<
  Record<AutoMovieArchetypeExerciseBall.Dimension, AutoMovieModelUnit>
> = { diameter: "m", mass: "kg" };
