import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/templates/gym/animal-parts/PartMeasure";

import { declareExerciseMatPart } from "../../internal/templates/gym/gym-parts/declareExerciseMatPart";
import { EXERCISE_MAT_SIZES } from "../../internal/templates/gym/training-apparatus/EXERCISE_MAT_SIZES";
import { EXERCISE_MAT_UNITS } from "../../internal/templates/gym/training-apparatus/EXERCISE_MAT_UNITS";

/** An exercise mat for yoga, stretching or floor work. */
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
   * - `top`: the top of a mat laid out.
   * - `roll`: the middle of a mat rolled up, `+X` along the roll, gripped round.
   */
  export type Affordance = "top" | "roll";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`, `width`, `thickness`: the mat's.
   * - `mass`: kilograms.
   * - `roll`: the outer diameter of a mat rolled up.
   * - `core`: the hole through the middle of that roll.
   */
  export type Dimension = "length" | "width" | "thickness" | "mass" | "roll" | "core";

  /** The mats of each kind that were read, by their names in `SIZES`. */
  export interface IKindSizes {
    /** The Manduka PRO's 71 in and 85 in lengths. */
    yoga: keyof typeof EXERCISE_MAT_SIZES.yoga;

    /** The two paired footprints of the thick mat. */
    gym: keyof typeof EXERCISE_MAT_SIZES.gym;
  }

  /** Catalogue lengths by model. */
  export type Size = IKindSizes[Kind];

  /** The parameters: a mat measured whole, or the kind of one that was read. */
  export type IParams =
    | IOwnParams
    | {
        [K in Kind]: IKindParams<K>;
      }[Kind];

  /** A mat of the author's own sizes. */
  export interface IOwnParams
    extends IMat, Record<Exclude<Dimension, "roll" | "core">, number> {
    kind?: undefined;
    size?: undefined;
  }

  /** A read mat of one kind, with any measure of the author's in place of its own. */
  export interface IKindParams<K extends Kind>
    extends IMat, Partial<Record<Exclude<Dimension, "roll" | "core">, number>> {
    /** Which mat. */
    kind: K;

    /** The mat that was read; drawn from the seed when absent. */
    size?: IKindSizes[K];
  }

  /** What every mat may have besides its sizes. */
  export interface IMat {
    location?: IAutoMovieCompilerLocation;

    /** The mat rolled up as it is carried; laid out when absent. */
    rolled?: IRoll;

    /** How deep the mat gives under a measured load; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** Flat sRGB swatch of the mat; violet for a yoga mat and dark grey otherwise when absent. */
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

  /** No rule bounds a mat. */
  export const BANDS = {} as const;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: ["yoga", "gym"] as readonly Kind[],
  } as const;

  /** A mat that is one part, of a kind that was read or of its author's own sizes. */
  export type IPartParams = IPartGymMat | IPartYogaMat;

  /** A thicker gym mat, which a mat of no stated kind is. */
  export interface IPartGymMat extends IPartMat {
    readonly kind?: "gym";

    /** The mat that was read; `74in` when absent. */
    readonly size?: IKindSizes["gym"];
  }

  /** A thin yoga mat. */
  export interface IPartYogaMat extends IPartMat {
    readonly kind: "yoga";

    /** The mat that was read; `71in` when absent. */
    readonly size?: IKindSizes["yoga"];
  }

  /** The mat's own measures, each that of the mat that was read when absent. */
  export interface IPartMat
    extends
      Readonly<Partial<Record<"length" | "width" | "thickness", PartMeasure>>> {
    /** The whole mat, kilograms. */
    readonly massKg?: PartMeasure;

    /** The mat rolled up as it is carried; laid out when absent. */
    readonly rolled?: IPartRoll;

    /** How deep the mat gives under a measured load; rigid when absent. */
    readonly pressed?: IAutoMovieRigMaterial.IPressed;

    /** Matter of the mat; `foam` when absent. */
    readonly material?: string;

    /** `#rrggbb`; violet for a yoga mat and dark grey otherwise when absent. */
    readonly color?: string;
  }

  /** A mat rolled up along its length, metres. */
  export interface IPartRoll {
    /** Outer diameter of the roll. */
    readonly diameter: PartMeasure;

    /** Diameter of the hole through its middle; rolled tight when absent. */
    readonly core?: PartMeasure;
  }

  /**
   * Declare a mat as one part that lies on the floor over `base`.
   *
   * Laid out it runs along `Z` and has the site `top`; rolled up it lies along `X` and has the
   * site `roll`.
   *
   * @param params The mat and any measure of its author's in place of its own.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareExerciseMatPart(params);
  }
}
