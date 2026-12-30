import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { GROOMING_PROP_DRAW_UNITS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawDimension } from "../../../internal/handheld-accessories/GroomingPropDrawDimension";
import { TOOTHBRUSH_BUILD } from "../../../internal/handheld-accessories/TOOTHBRUSH_BUILD";
import { TOOTHBRUSH_COLORS } from "../../../internal/handheld-accessories/TOOTHBRUSH_COLORS";
import { TOOTHBRUSH_DRESS } from "../../../internal/handheld-accessories/TOOTHBRUSH_DRESS";
import { createToothbrushArchetype } from "../../../internal/handheld-accessories/createToothbrushArchetype";
import { declareToothbrushPart } from "../../../internal/table-prop-parts/declareToothbrushPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a toothbrush with an upward bristle contact and a handle grip. */
export namespace AutoMovieArchetypeToothbrush {
  /**
   * Build a toothbrush with its butt at Z zero and bristles toward `+Z`.
   *
   * The measured head sits at the far end with its rows of tufts, whose tips
   * are the working face toward `+Y`.
   *
   * Use `detail: "high"` to show the swelled handle, its thin neck and the head's round
   * corners.
   *
   * @param params Source and specimen measurements in metres, kilograms and degrees.
   * @param seed Optional stream for catalogue choices and tube length.
   * @returns The model declaration with grip and working contacts.
   */
  export function create(
    params: AutoMovieArchetypeToothbrush.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeToothbrush.Affordance,
    GroomingPropDrawDimension
  > {
    const { detail, ...brush } = params;
    return dressModel(
      createToothbrushArchetype(brush, seed),
      detail,
      TOOTHBRUSH_DRESS,
    );
  }

  /**
   * The brush as a composable part, the reference brush where the author states no other.
   *
   * It lies as {@link create} lays it and has the same places. Its tufts are counted
   * by `tufts`, which spreads them evenly along the head. Another brush weighs by its plastic
   * unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareToothbrushPart(params, REFERENCE, { ...BUILD, ...params.build });
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference brush, metres, each as {@link IParams} explains it. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass" | "tuftGap">, PartMeasure>>
    > {
    /** Measured indentation of the bristles of one tuft. Omit for a rigid surface. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /**
     * How many tufts stand along a row; 7 when absent.
     *
     * @type uint
     * @minimum 1
     */
    readonly tufts?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the brush, kilograms. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Power `grip` at the handle midpoint and upward `face` on the bristle head. */
  export type Affordance = "face" | "grip";

  /**
   * Overall length along Z and handle diameter as `width`, in metres. Mass is
   * in kilograms.
   */
  export type Dimension =
    | "length"
    | "width"
    | "mass"
    | "headLength"
    | "headHeight"
    | "bristleHeight"
    | "tuftGap";

  /** How the tufts stand on the head. */
  export interface IBuild {
    /**
     * How many rows run along the head. Their parts are `tuft1` at `-X`, `tuft2` and
     * so on.
     *
     * @type uint
     * @minimum 1
     */
    rows: number;

    /** From one row's middle to the next, as a share of `width`. */
    rowSpacing: number;

    /** A tuft's thickness, as a share of `width`; less than `rowSpacing`. */
    tuft: number;
  }

  /** The tufts of a brush that states nothing else. */
  export const BUILD: Readonly<IBuild> = TOOTHBRUSH_BUILD;

  /** What of a toothbrush has a colour of its own. */
  export type Colored = keyof typeof TOOTHBRUSH_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = TOOTHBRUSH_COLORS;

  /** Measured inputs for the selected specimen. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    length: number;
    width: number;
    mass: number;
    headLength: number;
    /** Height of the head with its bristles. */
    headHeight: number;
    /** Length of the bristles, less than `headHeight`; 0.6 of it when absent. */
    bristleHeight?: number;
    /** Least space between two tufts of a row; 0.08 of the width when absent. */
    tuftGap?: number;
    /** How deep one tuft gives under measured loads; absent, it stands stiff. */
    squeeze?: IAutoMovieModelYieldSqueeze;
    /** What differs from {@link BUILD}. */
    build?: Readonly<Partial<IBuild>>;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Metres for lengths, kilograms for the mass and degrees for a turn. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GROOMING_PROP_DRAW_UNITS;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured toothbrush.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, "length" | "width" | "mass" | "headLength" | "headHeight">
  > = {
    length: 0.185,
    width: 0.011,
    mass: 0.021,
    headLength: 0.028,
    headHeight: 0.017,
  };
}
