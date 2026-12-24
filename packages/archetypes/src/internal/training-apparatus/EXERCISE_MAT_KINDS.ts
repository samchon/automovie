import type { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind, for a caller that reads one at run time. */
export const EXERCISE_MAT_KINDS: readonly AutoMovieArchetypeExerciseMat.Kind[] = kindsOf<AutoMovieArchetypeExerciseMat.Kind>(
  {
    yoga: true,
    gym: true,
  },
);
