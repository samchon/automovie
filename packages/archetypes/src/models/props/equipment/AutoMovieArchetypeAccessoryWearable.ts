import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import { ACCESSORY_UNITS } from "../../../internal/accessory-wearable/ACCESSORY_UNITS";
import { BELT_BUCKLE } from "../../../internal/accessory-wearable/BELT_BUCKLE";
import { BELT_COLORS } from "../../../internal/accessory-wearable/BELT_COLORS";
import { BELT_KEEPER } from "../../../internal/accessory-wearable/BELT_KEEPER";
import { BELT_LAP } from "../../../internal/accessory-wearable/BELT_LAP";
import { BELT_LOOP } from "../../../internal/accessory-wearable/BELT_LOOP";
import { BELT_TONGUE } from "../../../internal/accessory-wearable/BELT_TONGUE";
import { createBelt } from "../../../internal/accessory-wearable/createBelt";
import { createFastenedBelt } from "../../../internal/accessory-wearable/createFastenedBelt";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";

/**
 * Declares a belt with a buckle, laid open or fastened round a waist.
 *
 * Accessories of cloth are declared apart: `AutoMovieArchetypeDressGlove`,
 * `AutoMovieArchetypeNecktie` and `AutoMovieArchetypeScarf`.
 */
export namespace AutoMovieArchetypeAccessoryWearable {
  /**
   * Declare a belt lying flat along X with its buckle toward `+X`, or one
   * fastened round an upright oval waist with its buckle toward `+Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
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
    return params.kind === "belt"
      ? createBelt(params, seed)
      : createFastenedBelt(params, seed);
  }

  /** A belt laid open, or the same belt fastened. */
  export type Kind = "belt" | "fastenedBelt";

  /**
   * Places:
   *
   * - `buckle`: the frame, pinched across its width.
   * - `pin`: the free end of the buckle's pin.
   * - `pinHinge`: on the open belt, the turn that lifts the pin off the frame and
   *   back over the strap.
   * - `tongueTip`: the strap's free end.
   * - `strapLoops`: the keeper, entered by the tongue.
   * - `wear`: the waist's place, inside the fastened belt or under the open
   *   one.
   */
  export type Affordance =
    | "buckle"
    | "pin"
    | "pinHinge"
    | "tongueTip"
    | "strapLoops"
    | "wear";

  /** What both forms measure, metres except `mass` in kilograms. */
  export type StrapDimension = "width" | "buckleWidth" | "thickness" | "mass";

  /**
   * Every measurement: an open belt adds its whole `length` and its pin's
   * `pinTravel` in degrees, a fastened one the `breadth` and `depth` of the room
   * inside it.
   */
  export type Dimension =
    | StrapDimension
    | "length"
    | "pinTravel"
    | "breadth"
    | "depth";

  /** The strap with its tongue and keeper, and the buckle with its pin. */
  export type Colored = "leather" | "metal";

  /** A belt's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = BELT_COLORS;

  /** The open belt's parameters. */
  export interface IBeltParams extends IBase {
    /** Selects the open belt. */
    kind: "belt";

    /** From the tongue's tip to the buckle's far side, metres. */
    length: number;

    /** How far the buckle's pin turns up from the frame, degrees. */
    pinTravel: number;

    /**
     * What was measured of the strap's leather, the warp values along its
     * length. Without it the strap is rigid. With it the strap hangs limp from
     * the buckle.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /**
     * Length round the waist that it is to close round, metres. The channel `closed` from 0
     * to 1 then bends the strap round it and puts the tongue through the buckle. The belt
     * stays open when absent, and a measured `sheet` is closed by what holds it instead.
     */
    waist?: number;

    /** What differs of its keeper from {@link LOOP}. */
    loop?: Partial<ILoop>;

    /** What differs of its tongue from {@link TONGUE}. */
    tongue?: Partial<ITongue>;
  }

  /** The fastened belt's parameters. */
  export interface IFastenedBeltParams extends IBase {
    /** Selects the fastened belt. */
    kind: "fastenedBelt";

    /** Room inside from side to side, metres. */
    breadth: number;

    /** Room inside from front to back, metres. */
    depth: number;

    /** The loop that holds the tongue; {@link KEEPER} when absent. */
    keeper?: IKeeper;

    /**
     * How far round the waist the tongue reaches from the buckle's middle, degrees;
     * {@link LAP} when absent.
     *
     * @exclusiveMinimum 0
     * @maximum 90
     */
    lap?: number;
  }

  /** The loop of a fastened belt, as shares of the strap's thickness. */
  export interface IKeeper {
    /** Its width along the strap. */
    width: number;

    /** Its depth through the strap's layers, one thickness of it over the tongue. */
    height: number;
  }

  /** The keeper of an open belt. */
  export interface ILoop {
    /** How far behind the buckle's bar it sits, in widths of the buckle. */
    behind: number;

    /** Its width along the strap, in thicknesses of the strap. */
    width: number;
  }

  /** The free end of an open belt, in widths of the strap. */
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

  interface IBase extends Record<StrapDimension, number> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `belt`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What differs of the buckle from {@link BUCKLE}. */
    buckle?: Partial<IBuckle>;
  }

  /** The keeper of a fastened belt where the author states none. */
  export const KEEPER: Readonly<IKeeper> = BELT_KEEPER;

  /** The estimated keeper of an open belt. */
  export const LOOP: Readonly<ILoop> = BELT_LOOP;

  /** The estimated tongue of an open belt. */
  export const TONGUE: Readonly<ITongue> = BELT_TONGUE;

  /** How far round the waist a belt's tongue reaches, degrees; an estimate. */
  export const LAP: number = BELT_LAP;

  /** The estimated frame of a belt's buckle. */
  export const BUCKLE: Readonly<IBuckle> = BELT_BUCKLE;

  /** Parameters of either form. */
  export type IParams = IBeltParams | IFastenedBeltParams;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ACCESSORY_UNITS;

  /** No form has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { belt: {}, fastenedBelt: {} };

  /**
   * One layout of each form, for display and for callers without a measured
   * belt. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: {
    readonly belt: Omit<IBeltParams, "kind" | "location" | "id">;
    readonly fastenedBelt: Omit<
      IFastenedBeltParams,
      "kind" | "location" | "id"
    >;
  } = {
    belt: {
      length: 1.05,
      width: 0.035,
      buckleWidth: 0.05,
      thickness: 0.004,
      pinTravel: 120,
      mass: 0.2,
    },
    fastenedBelt: {
      breadth: 0.31,
      depth: 0.22,
      width: 0.035,
      buckleWidth: 0.05,
      thickness: 0.004,
      mass: 0.2,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      belt: true,
      fastenedBelt: true,
    }),
  } as const;
}
