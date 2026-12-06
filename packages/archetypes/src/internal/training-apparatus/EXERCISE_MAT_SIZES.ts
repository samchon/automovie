import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeExerciseMat } from "../../gym/AutoMovieArchetypeExerciseMat";

/**
 * The figures each size fixes, by kind, the default first: the Manduka PRO 6
 * mm at 71 in weighs 7.5 lb (3.4 kg) and at 85 in 4.3 kg (both at the
 * addresses `MANDUKA` gives).
 */
export const EXERCISE_MAT_SIZES: Readonly<{
  [K in AutoMovieArchetypeExerciseMat.Kind]?: Readonly<
    Record<
      AutoMovieArchetypeExerciseMat.IKindSizes[K],
      Readonly<
        Partial<Record<AutoMovieArchetypeExerciseMat.Dimension, number>>
      >
    >
  >;
}> = {
  yoga: {
    "71in": { length: 71 * AutoMovieArchetypeUnits.INCH, mass: 3.4 },
    "85in": { length: 85 * AutoMovieArchetypeUnits.INCH, mass: 4.3 },
  },
};
