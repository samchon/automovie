import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeExerciseMat } from "../../gym/AutoMovieArchetypeExerciseMat";
import { EXERCISE_MAT_MANDUKA_SOURCE } from "./EXERCISE_MAT_MANDUKA_SOURCE";
import { EXERCISE_MAT_THICK_SOURCE } from "./EXERCISE_MAT_THICK_SOURCE";

/** The band of each free dimension, by kind. */
export const EXERCISE_MAT_BANDS: Readonly<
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
      EXERCISE_MAT_MANDUKA_SOURCE,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.006,
      0.006,
      EXERCISE_MAT_MANDUKA_SOURCE,
    ),
  },
  gym: {
    length: AutoMovieArchetypeBand.metres(
      73.2 * AutoMovieArchetypeUnits.INCH,
      74 * AutoMovieArchetypeUnits.INCH,
      EXERCISE_MAT_THICK_SOURCE,
    ),
    width: AutoMovieArchetypeBand.metres(
      24 * AutoMovieArchetypeUnits.INCH,
      24.3 * AutoMovieArchetypeUnits.INCH,
      EXERCISE_MAT_THICK_SOURCE,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.5 * AutoMovieArchetypeUnits.INCH,
      0.5 * AutoMovieArchetypeUnits.INCH,
      EXERCISE_MAT_THICK_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      2.2 * AutoMovieArchetypeUnits.POUND,
      2.2 * AutoMovieArchetypeUnits.POUND,
      EXERCISE_MAT_THICK_SOURCE,
    ),
  },
};
