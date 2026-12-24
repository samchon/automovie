import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";

/**
 * The figures each size fixes, by kind: the Manduka PRO 6
 * mm at 71 in weighs 7.5 lb (3.4 kg) and at 85 in 4.3 kg (both at the
 * addresses `EXERCISE_MAT_MANDUKA_SOURCE` gives).
 */
export const EXERCISE_MAT_SIZES = {
  gym: {
    "74in": {
      length: 74 * AutoMovieArchetypeUnits.INCH,
      width: 24 * AutoMovieArchetypeUnits.INCH,
    },
    "73.2in": {
      length: 73.2 * AutoMovieArchetypeUnits.INCH,
      width: 24.3 * AutoMovieArchetypeUnits.INCH,
    },
  },
  yoga: {
    "71in": { length: 71 * AutoMovieArchetypeUnits.INCH, mass: 3.4 },
    "85in": { length: 85 * AutoMovieArchetypeUnits.INCH, mass: 4.3 },
  },
} as const satisfies {
  [K in AutoMovieArchetypeExerciseMat.Kind]: Record<
    AutoMovieArchetypeExerciseMat.IKindSizes[K],
    Partial<Record<AutoMovieArchetypeExerciseMat.Dimension, number>>
  >;
};
