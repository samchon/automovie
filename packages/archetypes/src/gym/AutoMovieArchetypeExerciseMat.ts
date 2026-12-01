import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { ExerciseMatRecipe } from "./internal/ExerciseMatRecipe";
import { createExerciseMat } from "./internal/createExerciseMat";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeExerciseMatData } from "./internal/AutoMovieArchetypeExerciseMatData";

/** Public operations for Auto Movie Archetype Exercise Mat. */
export namespace AutoMovieArchetypeExerciseMat {
  /**
   * The kinds of mat:
   *
   * - `yoga`: a thin yoga mat in a read length.
   * - `gym`: a thicker gym mat of one size.
   */
  export type Kind = "yoga" | "gym";

  /** The affordance ids: `surface`, the mat's top. */
  export type Affordance = "surface";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`, `width`, `thickness`: the mat's.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "width" | "thickness" | "mass";

  /**
   * The read size names each kind selects from in `SIZES`, `never` for a kind
   * without read sizes.
   */
  export interface IKindSizes {
    /** The Manduka PRO's 71 in and 85 in lengths. */
    yoga: "71in" | "85in";

    /** None: a gym mat has one size. */
    gym: never;
  }

  /** A yoga mat's lengths, Manduka PRO's that it gives a mass for. */
  export type Size = IKindSizes[Kind];

  /**
   * The parameters: the kind, a yoga mat's size, and any free dimension fixed
   * to a value inside its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Which mat. */
    kind: K;

    /**
     * A yoga mat's length; drawn from the seed when absent. A gym mat has one
     * size.
     */
    size?: IKindSizes[K];

    /** The model's id, unique in a scene; `exerciseMat` when absent. */
    id?: string;
  }

  /**
   * An exercise mat laid on the floor: a thin yoga mat or a thicker gym mat.
   *
   * It lies flat, centred over the origin, its length along `Z`. `surface` is
   * its top, where a body lies, kneels or stands for a floor exercise.
   *
   * @param params The kind, a yoga mat's length and any dimension the author
   *   fixes.
   * @param seed The seed that draws a yoga mat's length when it is not given
   *   and every dimension left free inside its band; absent, the first length
   *   and the middle of each band.
   * @returns The mat.
   * @throws {AutoMovieArchetypeRefusal} For a length Manduka does not list with
   *   a mass, or one named for a gym mat, a fixed dimension outside its band,
   *   or one only the other kind has.
   */
  export function create(
    params: AutoMovieArchetypeExerciseMat.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeExerciseMat.Affordance,
    AutoMovieArchetypeExerciseMat.Dimension
  > {
    return createExerciseMat(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeExerciseMat.Kind[] = [
    "yoga",
    "gym",
  ];

  /** Each dimension's unit, which its band and any model's figure for it share. */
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

  /**
   * The figures each size fixes, by kind, the default first: the Manduka PRO 6
   * mm at 71 in weighs 7.5 lb (3.4 kg) and at 85 in 4.3 kg (both at the
   * addresses `MANDUKA` gives).
   */
  export const SIZES: Readonly<{
    [ExerciseMatRecipe.K in AutoMovieArchetypeExerciseMat.Kind]?: Readonly<
      Record<
        AutoMovieArchetypeExerciseMat.IKindSizes[ExerciseMatRecipe.K],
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

  /** The band of each free dimension, by kind. */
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
