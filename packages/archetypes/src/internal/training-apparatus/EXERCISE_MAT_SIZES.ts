import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";

/**
 * The figures each size fixes, by kind, the default first: the Manduka PRO 6
 * mm at 71 in weighs 7.5 lb (3.4 kg) and at 85 in 4.3 kg (both at the
 * addresses `EXERCISE_MAT_MANDUKA_SOURCE` gives).
 */
export const EXERCISE_MAT_SIZES: Readonly<
  Record<
    "yoga",
    Readonly<
      Record<
        AutoMovieArchetypeExerciseMat.Size,
        Readonly<{ length: number; mass: number }>
      >
    >
  >
> = {
  yoga: {
    "71in": { length: 71 * AutoMovieArchetypeUnits.INCH, mass: 3.4 },
    "85in": { length: 85 * AutoMovieArchetypeUnits.INCH, mass: 4.3 },
  },
};
