import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareCurlBarPart } from "../../internal/gym-parts/declareCurlBarPart";
import type { BarSleeveAffordance } from "../../internal/strength-equipment/BarSleeveAffordance";
import type { BarSleeveDimension } from "../../internal/strength-equipment/BarSleeveDimension";
import { CURL_BAR_UNITS } from "../../internal/strength-equipment/CURL_BAR_UNITS";
import type { IBarSleeveParams } from "../../internal/strength-equipment/IBarSleeveParams";
import { STRENGTH_COLORS } from "../../internal/strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../../internal/strength-equipment/STRENGTH_DRESSES";
import { createCurlBar } from "../../internal/strength-equipment/createCurlBar";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";

/** A short bar with slanted grips: the EZ curl bar. */
export namespace AutoMovieArchetypeCurlBar {
  /**
   * Declares one curl bar along `X`, its sleeves' axis through the origin.
   *
   * Each hand takes the inner or the outer grip of its half, slanted opposite
   * ways, from the `-Z` side. Each sleeve turns on a bearing of its own and
   * carries `discs`, loose plates or both.
   *
   * Use `detail: "high"` for knurled bends, sleeves with collars and end caps and plates
   * with a rim and a hub.
   *
   * @param params The bar's own measures and its load.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeCurlBar.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCurlBar.Affordance,
    AutoMovieArchetypeCurlBar.Dimension
  > {
    const { detail, ...bar } = params;
    return dressModel(
      createCurlBar(bar, seed),
      detail,
      STRENGTH_DRESSES.curlBar,
    );
  }

  /**
   * The affordance ids, the left ones at `+X`:
   *
   * - `leftInner`, `rightInner`: the grips beside the middle, lower at their outer
   *   ends.
   * - `leftOuter`, `rightOuter`: the grips beside the sleeves, lower at their inner
   *   ends.
   * - `leftSleeveMount`, `rightSleeveMount`: where the `bore` of the next loose plate is set.
   * - `spinLeft`, `spinRight`: the bearing each sleeve turns on, without limit.
   */
  export type Affordance =
    | "leftInner" | "leftOuter" | "rightInner" | "rightOuter"
    | BarSleeveAffordance;

  /** Every dimension, described at the parameters; `length` is the whole bar. */
  export type Dimension =
    | "diameter" | "mass" | "middle" | "inner" | "outer" | "camber"
    | BarSleeveDimension;

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CURL_BAR_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The parts that have a color of their own:
   *
   * - `bar`, `sleeves`, `discs`: each its own.
   */
  export type Colored = "bar" | "sleeves" | "discs";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.curlBar;

  /** One curl bar. Lengths are in metres. */
  export interface IParams
    extends IBarSleeveParams, AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `curlBar` when absent. */
    id?: string;

    /** Diameter of the bar where it is gripped. */
    diameter: number;

    /** The bar without its discs, kilograms. */
    mass: number;

    /** Length of the level piece in the middle. */
    middle: number;

    /** Length of an inner grip across the bar. */
    inner: number;

    /** Length of an outer grip across the bar. */
    outer: number;

    /** How far the bend between the two grips lies under the sleeves' axis. */
    camber: number;
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    between: 0.8001,
    collar: 0.0254,
    loadable: 0.2667,
    sleeve: 0.0498,
    diameter: 0.0285,
    mass: 13.6,
    middle: 0.1,
    inner: 0.13,
    outer: 0.13,
    camber: 0.045,
  } as const;

  /** A curl bar that is one part, each size as {@link IParams} describes it, with its plates. */
  export interface IPartParams
    extends
      AutoMovieArchetypeSleeve.ILoading,
      Readonly<
        Partial<
          Record<
            | "between" | "collar" | "loadable" | "sleeve"
            | "diameter" | "middle" | "inner" | "outer" | "camber",
            PartMeasure
          >
        >
      > {
    /** The whole bar without plates, kilograms. */
    readonly massKg?: PartMeasure;

    /** The bent bar between the two sleeves, which share the rest; an estimate when absent. */
    readonly frameKg?: PartMeasure;

    /** Matter of the bent bar; `steel` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`; each plate states its own. */
    readonly colors?: Readonly<Partial<Record<Exclude<Colored, "discs">, string>>>;
  }

  /**
   * Declare a curl bar as one part along `X`, its sleeves' axis through `base`.
   *
   * `leftInnerGrip`, `leftOuterGrip` and those of the right are the four slanted grips, taken
   * from the `-Z` side. The sleeves and the plates on them are those of the barbell's part.
   *
   * @param params The sizes and the plates; an empty bar of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCurlBarPart(params);
  }
}
