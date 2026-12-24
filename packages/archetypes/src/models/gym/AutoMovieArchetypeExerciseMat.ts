import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";

import { EXERCISE_MAT_BANDS } from "../../internal/training-apparatus/EXERCISE_MAT_BANDS";
import { EXERCISE_MAT_KINDS } from "../../internal/training-apparatus/EXERCISE_MAT_KINDS";
import { EXERCISE_MAT_SIZES } from "../../internal/training-apparatus/EXERCISE_MAT_SIZES";
import { EXERCISE_MAT_UNITS } from "../../internal/training-apparatus/EXERCISE_MAT_UNITS";
import { createExerciseMat } from "../../internal/training-apparatus/createExerciseMat";

/** Public operations for Auto Movie Archetype Exercise Mat. */
export namespace AutoMovieArchetypeExerciseMat {
  /**
   * The kinds of mat:
   *
   * - `yoga`: a thin yoga mat in a read length.
   * - `gym`: a thicker gym mat.
   */
  export type Kind = "yoga" | "gym";

  /**
   * The affordance ids:
   *
   * - `surface`: the top of a mat laid out.
   * - `roll`: the middle of a mat rolled up, `+X` along the roll, gripped round.
   */
  export type Affordance = "surface" | "roll";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`, `width`, `thickness`: the mat's.
   * - `mass`: kilograms.
   * - `roll`: the outer diameter of a mat rolled up.
   * - `core`: the hole through the middle of that roll.
   */
  export type Dimension = "length" | "width" | "thickness" | "mass" | "roll" | "core";

  /**
   * The read size names each kind selects from in `SIZES`, `never` for a kind
   * without read sizes.
   */
  export interface IKindSizes {
    /** The Manduka PRO's 71 in and 85 in lengths. */
    yoga: "71in" | "85in";

    /** The two paired footprints of the thick mat. */
    gym: "74in" | "73.2in";
  }

  /** Catalogue lengths by model. */
  export type Size = IKindSizes[Kind];

  /**
   * The parameters: the kind, a catalogue size, and any other measure in place of
   * the catalogue's.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Exclude<Dimension, "roll" | "core">, number>
  > {
    location: IAutoMovieCompilerLocation;

    /** The mat rolled up as it is carried; laid out when absent. */
    rolled?: IRoll;

    /** How deep the mat gives under a measured load; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** Which mat. */
    kind: K;

    /**
     * A catalogue footprint selected by the seed when absent.
     */
    size?: IKindSizes[K];

    /** Flat sRGB swatch of the mat; violet for yoga and dark grey for a gym when absent. */
    color?: string;

    /** The model's id, unique in a scene; `exerciseMat` when absent. */
    id?: string;
  }

  /** A mat rolled up along its length, as measured. */
  export interface IRoll {
    /** Outer diameter of the roll, metres. */
    diameter: number;

    /** Diameter of the hole through its middle, metres; rolled tight when absent. */
    core?: number;
  }

  /**
   * An exercise mat: a thin yoga mat or a thicker gym mat, laid out or rolled up.
   *
   * Laid out it lies flat, centred over the origin, its length along `Z`.
   * `surface` is its top, where a body lies, kneels or stands for a floor
   * exercise. Rolled up it rests on the floor over the origin, its width along
   * `X`, and `roll` is where a hand or an arm closes round it.
   *
   * @param params Any measure of this specimen, its roll and how far it gives.
   * @param seed Selects remaining catalogue or regulation dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeExerciseMat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeExerciseMat.Affordance,
    AutoMovieArchetypeExerciseMat.Dimension
  > {
    return createExerciseMat(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = EXERCISE_MAT_KINDS;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = EXERCISE_MAT_UNITS;

  /**
   * The figures each size fixes, by kind, in inches: the Manduka PRO 6
   * mm at 71 in weighs 7.5 lb (3.4 kg) and at 85 in 4.3 kg
   * (https://www.manduka.com/products/manduka-pro-yoga-mat,
   * https://eu.manduka.com/blogs/faq/help-center-pro-series-yoga-mats-manduka-eu).
   */
  export const SIZES: Readonly<{
    [K in Kind]?: Readonly<
      Record<IKindSizes[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = EXERCISE_MAT_SIZES;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = EXERCISE_MAT_BANDS;
}
