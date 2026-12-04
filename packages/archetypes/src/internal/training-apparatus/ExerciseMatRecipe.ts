import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeExerciseMat } from "../../gym/AutoMovieArchetypeExerciseMat";
import { AutoMovieArchetypeExerciseMatData } from "./AutoMovieArchetypeExerciseMatData";

/*
 * The recipe values AutoMovieArchetypeExerciseMat publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace ExerciseMatRecipe {
  /* Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeExerciseMat.Kind[] = [
    "yoga",
    "gym",
  ];

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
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

  /*
   * The figures each size fixes, by kind, the default first: the Manduka PRO 6
   * mm at 71 in weighs 7.5 lb (3.4 kg) and at 85 in 4.3 kg (both at the
   * addresses `MANDUKA` gives).
   */
  export const SIZES: Readonly<{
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

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeExerciseMat.Kind,
      Readonly<
        Partial<
          Record<
            AutoMovieArchetypeExerciseMat.Dimension,
            IAutoMovieArchetypeBand
          >
        >
      >
    >
  > = {
    yoga: {
      width: AutoMovieArchetypeBand.metres(
        0.66,
        0.66,
        AutoMovieArchetypeExerciseMatData.MANDUKA,
      ),
      thickness: AutoMovieArchetypeBand.metres(
        0.006,
        0.006,
        AutoMovieArchetypeExerciseMatData.MANDUKA,
      ),
    },
    gym: {
      length: AutoMovieArchetypeBand.metres(
        73.2 * AutoMovieArchetypeUnits.INCH,
        74 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeExerciseMatData.THICK,
      ),
      width: AutoMovieArchetypeBand.metres(
        24 * AutoMovieArchetypeUnits.INCH,
        24.3 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeExerciseMatData.THICK,
      ),
      thickness: AutoMovieArchetypeBand.metres(
        0.5 * AutoMovieArchetypeUnits.INCH,
        0.5 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeExerciseMatData.THICK,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        2.2 * AutoMovieArchetypeUnits.POUND,
        2.2 * AutoMovieArchetypeUnits.POUND,
        AutoMovieArchetypeExerciseMatData.THICK,
      ),
    },
  };
}
