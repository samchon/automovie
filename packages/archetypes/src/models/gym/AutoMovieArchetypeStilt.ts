import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { BALANCE_COLORS } from "../../internal/balance-apparatus/BALANCE_COLORS";
import { BALANCE_DRESSES } from "../../internal/balance-apparatus/BALANCE_DRESSES";
import { STILT_UNITS } from "../../internal/balance-apparatus/STILT_UNITS";
import { createStilt } from "../../internal/balance-apparatus/createStilt";
import { dressModel } from "../../internal/detail-forms/dressModel";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** One walking stilt, strapped to the leg of a stilt walker. */
export namespace AutoMovieArchetypeStilt {
  /**
   * A walking stilt: a foot platform strapped under the foot on an upright pole
   * that ends in a rubber tip.
   *
   * It stands on its tip at the origin, the pole along `Y`. `foot` is the
   * platform's top at the pole's head, `+Y` up, `+Z` the toes' way: the sole
   * stands there. `tip` is the pole's foot on the floor. A `strap` holds the foot down
   * and a `brace` holds the calf in `calf`; its bar stands at `+X`, so it lies outside
   * a left leg.
   *
   * Use `detail: "high"` for the tread of the platform and the turned end of its brace.
   *
   * @param params The installed measurements and source.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeStilt.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStilt.Affordance,
    AutoMovieArchetypeStilt.Dimension
  > {
    const { detail, ...stilt } = params;
    return dressModel(createStilt(stilt, seed), detail, BALANCE_DRESSES.stilt);
  }

  /**
   * The affordance ids: `foot`, the platform's top; `tip`, the pole's foot on
   * the floor; `calf`, the middle of the brace's cuff, `+Y` up along the shin.
   */
  export type Affordance = "foot" | "tip" | "calf";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the platform's top above the tip.
   * - `length`, `width`, `platform`: the platform's, heel to toe, across and thick.
   * - `poleDiameter`: the pole's thickness.
   * - `strapWidth`, `strapRise`, `strapThickness`: the strap's, as `IStrap` names them.
   * - `brace`, `braceDiameter`, `cuff`, `cuffHeight`, `cuffWall`, `cuffOpening`: the
   *   brace's, as `IBrace` names them, the last in degrees.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height" | "length" | "width" | "platform" | "poleDiameter" | "mass"
    | "strapWidth" | "strapRise" | "strapThickness"
    | "brace" | "braceDiameter" | "cuff" | "cuffHeight" | "cuffWall" | "cuffOpening";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = STILT_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `pole`, `platform`, `strap`, `brace`, `cuff`: each its own.
   */
  export type Colored = "pole" | "platform" | "strap" | "brace" | "cuff";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BALANCE_COLORS.stilt;

  /** Measurements of one specimen. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions, Record<
    "height" | "length" | "width" | "platform" | "poleDiameter" | "mass",
    number
  > {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The strap over the foot; none when absent. */
    strap?: IStrap;

    /** The brace beside the shin; none when absent. */
    brace?: IBrace;

    /** The model's id, unique in a scene; `stilt` when absent. */
    id?: string;
  }

  /** A band over the foot from edge to edge of the platform, metres. */
  export interface IStrap {
    /** Along the foot. */
    width: number;

    /** Its middle's underside above the platform: the instep's height with the shoe. */
    rise: number;

    /** The band's thickness. */
    thickness: number;
  }

  /** A bar from the platform to a cuff round the calf, metres. */
  export interface IBrace {
    /** The cuff's middle above the platform. */
    height: number;

    /** The bar's thickness. */
    diameter: number;

    /** Clear width of the cuff. */
    cuff: number;

    /** The cuff's height along the shin. */
    cuffHeight: number;

    /** The cuff's wall. */
    wall: number;

    /** The part of the circle left open in front, degrees under 180; 100 when absent. */
    opening?: number;
  }

  /** This apparatus has no measured sampling bands. */
  export const BANDS = {} as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    height: 0.65,
    width: 0.1,
    length: 0.27,
    poleDiameter: 0.05,
    platform: 0.03,
    mass: 2.5,
    strap: { width: 0.04, rise: 0.09, thickness: 0.004 },
    brace: {
      height: 0.32,
      diameter: 0.014,
      cuff: 0.13,
      cuffHeight: 0.06,
      wall: 0.004,
    },
  } as const;
}
