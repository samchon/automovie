import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareTrapBarPart } from "../../internal/gym-parts/declareTrapBarPart";
import type { BarSleeveAffordance } from "../../internal/strength-equipment/BarSleeveAffordance";
import type { BarSleeveDimension } from "../../internal/strength-equipment/BarSleeveDimension";
import type { IBarSleeveParams } from "../../internal/strength-equipment/IBarSleeveParams";
import { STRENGTH_COLORS } from "../../internal/strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../../internal/strength-equipment/STRENGTH_DRESSES";
import { TRAP_BAR_UNITS } from "../../internal/strength-equipment/TRAP_BAR_UNITS";
import { createTrapBar } from "../../internal/strength-equipment/createTrapBar";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";

/** A hexagonal bar that a lifter stands inside: the trap or hex bar. */
export namespace AutoMovieArchetypeTrapBar {
  /**
   * Declares one trap bar in the plane of its sleeves, whose axis runs along `X`
   * through the origin.
   *
   * The lifter stands at the origin and faces `+Z`, a handle at either side. The
   * bar lies on its plates, so a scene that rests it on the floor places it a
   * plate's radius up.
   *
   * Use `detail: "high"` for knurled handles, sleeves with collars and end caps and plates
   * with a rim and a hub.
   *
   * @param params The bar's own measures and its load.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTrapBar.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTrapBar.Affordance,
    AutoMovieArchetypeTrapBar.Dimension
  > {
    const { detail, ...bar } = params;
    return dressModel(
      createTrapBar(bar, seed),
      detail,
      STRENGTH_DRESSES.trapBar,
    );
  }

  /**
   * The affordance ids, the left ones at `+X`:
   *
   * - `leftGrip`, `rightGrip`: the handles in the plane of the sleeves.
   * - `leftHighGrip`, `rightHighGrip`: the raised handles, with `raise`.
   * - `leftSleeveMount`, `rightSleeveMount`: where the `bore` of the next loose plate is set.
   * - `spinLeft`, `spinRight`: the bearing each sleeve turns on, without limit.
   */
  export type Affordance =
    | "leftGrip" | "rightGrip" | "leftHighGrip" | "rightHighGrip"
    | BarSleeveAffordance;

  /**
   * Every dimension, described at the parameters. `length` is the whole bar and
   * `reach` half the length of a handle.
   */
  export type Dimension =
    | "mass" | "width" | "flat" | "tube" | "spacing" | "handleDiameter" | "raise" | "reach"
    | BarSleeveDimension;

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = TRAP_BAR_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The parts that have a color of their own:
   *
   * - `frame`: the hexagon and its handles.
   * - `sleeves`, `discs`: each its own.
   */
  export type Colored = "frame" | "sleeves" | "discs";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.trapBar;

  /** One trap bar. Lengths are in metres. */
  export interface IParams
    extends IBarSleeveParams, AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `trapBar` when absent. */
    id?: string;

    /** The bar without its discs, kilograms. */
    mass: number;

    /** From the middle of the front side to the middle of the rear one. */
    width: number;

    /** Length of the front and of the rear side. */
    flat: number;

    /** Thickness of the frame's bars, which are drawn round. */
    tube: number;

    /** Between the two handles, no less than `flat`. */
    spacing: number;

    /** Diameter of a handle. */
    handleDiameter: number;

    /** Height of the raised handles over the low ones; absent without them. */
    raise?: number;
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    between: 1.3843,
    collar: 0.0254,
    loadable: 0.4064,
    sleeve: 0.0485,
    mass: 27.2,
    width: 0.7239,
    flat: 0.5,
    tube: 0.038,
    spacing: 0.635,
    handleDiameter: 0.034,
    raise: 0.1,
  } as const;

  /** A trap bar that is one part, each size as {@link IParams} describes it, with its plates. */
  export interface IPartParams
    extends
      AutoMovieArchetypeSleeve.ILoading,
      Readonly<
        Partial<
          Record<
            | "between" | "collar" | "loadable" | "sleeve"
            | "width" | "flat" | "tube" | "spacing" | "handleDiameter",
            PartMeasure
          >
        >
      > {
    /** Height of the raised handles over the low ones; `false` leaves them out. */
    readonly raise?: PartMeasure | false;

    /** The whole bar without plates, kilograms. */
    readonly massKg?: PartMeasure;

    /**
     * The hexagon with its handles, kilograms; the two sleeves share the rest. An estimate for
     * the bar of {@link REFERENCE} when absent.
     */
    readonly frameKg?: PartMeasure;

    /** Matter of the frame; `steel` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`; each plate states its own. */
    readonly colors?: Readonly<Partial<Record<Exclude<Colored, "discs">, string>>>;
  }

  /**
   * Declare a trap bar as one part in the level plane of its sleeves, whose axis runs along `X`
   * through `base`.
   *
   * The sites and the bearings are those of the bar that {@link create} makes, and the ends of
   * the sleeves, `leftEnd` and `rightEnd`.
   *
   * @param params The sizes and the plates; an empty bar of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTrapBarPart(params);
  }
}
