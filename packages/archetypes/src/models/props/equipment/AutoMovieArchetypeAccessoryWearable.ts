import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { ACCESSORY_UNITS } from "../../../internal/accessory-wearable/ACCESSORY_UNITS";
import { BELT_BUCKLE } from "../../../internal/accessory-wearable/BELT_BUCKLE";
import { BELT_COLORS } from "../../../internal/accessory-wearable/BELT_COLORS";
import { BELT_DRESS } from "../../../internal/accessory-wearable/BELT_DRESS";
import { BELT_LAP } from "../../../internal/accessory-wearable/BELT_LAP";
import { BELT_LOOP } from "../../../internal/accessory-wearable/BELT_LOOP";
import { BELT_TONGUE } from "../../../internal/accessory-wearable/BELT_TONGUE";
import { createBelt } from "../../../internal/accessory-wearable/createBelt";
import { declareBeltPart } from "../../../internal/accessory-wearable/declareBeltPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Declares a belt with a buckle, which lies open and closes round a waist.
 *
 * Accessories of cloth are declared apart: `AutoMovieArchetypeDressGlove`,
 * `AutoMovieArchetypeNecktie` and `AutoMovieArchetypeScarf`.
 */
export namespace AutoMovieArchetypeAccessoryWearable {
  /**
   * Declare a belt lying flat along X with its buckle toward `+X`.
   *
   * With a stated `waist` its channel `closed` from 0 to 1 bends the strap round that
   * waist and puts the tongue through the buckle. The waist then lies below the
   * buckle with its axis along Z, its front toward `+Y`. Use `detail: "high"` to show
   * the polished edges of the buckle's frame and of the keeper.
   *
   * @param params Source location, optional scene ID and the authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeAccessoryWearable.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeAccessoryWearable.Affordance,
    AutoMovieArchetypeAccessoryWearable.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(createBelt(own, seed), detail, BELT_DRESS);
  }

  /**
   * Places:
   *
   * - `buckle`: the frame, pinched across its width.
   * - `pin`: the free end of the buckle's pin.
   * - `pinHinge`: the turn that lifts the pin off the frame and back over the strap.
   * - `tongueTip`: the strap's free end.
   * - `strapLoops`: the keeper, entered by the tongue.
   * - `wear`: the middle of the stated waist, `+Y` up its axis, `+Z` to its front and
   *   as deep as the strap is wide. Without a waist, the strap's lower side in the
   *   middle.
   */
  export type Affordance =
    | "buckle"
    | "pin"
    | "pinHinge"
    | "tongueTip"
    | "strapLoops"
    | "wear";

  /** What every belt states, metres except `pinTravel` in degrees and `mass` in kilograms. */
  export type StrapDimension =
    | "width"
    | "buckleWidth"
    | "thickness"
    | "pinTravel"
    | "mass";

  /**
   * Every measurement: the strap's, the whole `length`, and with a waist the `breadth`,
   * `depth`, and compiler-solved perimeter `waistRound` of the room inside the closed belt.
   */
  export type Dimension = StrapDimension | "length" | "breadth" | "depth" | "waistRound";

  /** The strap with its tongue and keeper, and the buckle with its pin. */
  export type Colored = "leather" | "metal";

  /** A belt's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = BELT_COLORS;

  /** The room inside a closed belt, an oval. */
  export interface IWaist {
    /** Room inside from side to side, metres. */
    breadth: number;

    /** Room inside from front to back, metres. */
    depth: number;
  }

  /** The keeper of a belt. */
  export interface ILoop {
    /** How far behind the buckle's bar it sits, in widths of the buckle. */
    behind: number;

    /** Its width along the strap, in thicknesses of the strap. */
    width: number;

    /**
     * Its height from the strap's lower side, in thicknesses of the strap. What goes
     * beyond the strap and the tongue is its band over them.
     *
     * @exclusiveMinimum 2
     */
    height: number;
  }

  /** The free end of a belt, in widths of the strap. */
  export interface ITongue {
    /** Its width at the very end; the strap's own for a square end. */
    tip: number;

    /** How long the strap narrows toward it. */
    taper: number;
  }

  /** The frame of a buckle, in thicknesses of the strap. */
  export interface IBuckle {
    /** Width of the bar on every side. */
    bar: number;

    /** Radius of the corners of its opening. */
    round: number;
  }

  /** The estimated keeper of a belt. */
  export const LOOP: Readonly<ILoop> = BELT_LOOP;

  /** The estimated tongue of a belt. */
  export const TONGUE: Readonly<ITongue> = BELT_TONGUE;

  /** How far round the waist a belt's tongue reaches, degrees; an estimate. */
  export const LAP: number = BELT_LAP;

  /** The estimated frame of a belt's buckle. */
  export const BUCKLE: Readonly<IBuckle> = BELT_BUCKLE;

  /** A belt's parameters. How far its pin turns up from the frame is `pinTravel`. */
  export interface IParams
    extends Record<StrapDimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `belt`. */
    id?: string;

    /**
     * From the tongue's tip to the buckle's far side, metres. Absent, the belt is as long
     * as its `waist` and `lap` need.
     */
    length?: number;

    /**
     * The waist that the belt closes round: the breadth and the depth of its oval, or only
     * its length round, metres, which is then taken as a circle. A belt without one stays
     * open. A measured `sheet` is closed by what holds it instead.
     */
    waist?: number | IWaist;

    /**
     * How far round the oval the tongue reaches from the buckle's middle where no `length`
     * is stated, degrees; {@link LAP} when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 360
     */
    lap?: number;

    /**
     * What was measured of the strap's leather, the warp values along its
     * length. Without it the strap is rigid. With it the strap hangs limp from
     * the buckle.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What differs of the buckle from {@link BUCKLE}. */
    buckle?: Partial<IBuckle>;

    /** What differs of its keeper from {@link LOOP}. */
    loop?: Partial<ILoop>;

    /** What differs of its tongue from {@link TONGUE}. */
    tongue?: Partial<ITongue>;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ACCESSORY_UNITS;

  /** No dimension has a measured range; the author states every value. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {};

  /**
   * One belt for display and for callers without a measured one. Its sizes are
   * estimates that an author can state over.
   */
  export const REFERENCE: Readonly<Record<StrapDimension | "length", number>> = {
    length: 1.05,
    width: 0.035,
    buckleWidth: 0.05,
    thickness: 0.004,
    pinTravel: 120,
    mass: 0.2,
  };

  /** An estimated waist that the belt of {@link REFERENCE} goes round. */
  export const WAIST: Readonly<IWaist> = { breadth: 0.31, depth: 0.22 };

  /** A size of a part in metres or degrees, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a belt is made of as a part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<StrapDimension, "mass"> | "length", PartMeasure>>
    > {
    /** Waist inside the strap. A rigid strap then bends from open to closed by `closed`. */
    readonly waist?: number | IWaist;

    /** Extra turn of the tongue in degrees when the waist determines the length. */
    readonly lap?: number;

    /** Measured leather sheet stiffness; stiff when absent. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What differs of the buckle from {@link BUCKLE}. */
    readonly buckle?: Partial<IBuckle>;

    /** What differs of its keeper from {@link LOOP}. */
    readonly loop?: Partial<ILoop>;

    /** What differs of its tongue from {@link TONGUE}. */
    readonly tongue?: Partial<ITongue>;

    /** Mass of the belt, kilograms. */
    readonly kg?: number;
  }

  /**
   * A belt along X with a pin hinge and a keeper. With a waist the compiler
   * derives the length unless supplied. A measured sheet hangs from the buckle
   * and takes its shape from its holds instead of the closure control.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBeltPart(params, REFERENCE);
  }
}
