import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { HAIR_CARE_REFERENCE } from "../../../internal/hair-care/HAIR_CARE_REFERENCE";
import { HAIR_CARE_UNITS } from "../../../internal/hair-care/HAIR_CARE_UNITS";
import { createHairbrush } from "../../../internal/hair-care/createHairbrush";
import { createHairdryer } from "../../../internal/hair-care/createHairdryer";

/** Declares a paddle or round hairbrush and a pistol-grip hairdryer. */
export namespace AutoMovieArchetypeHairCare {
  /**
   * Declare a hair-care tool resting on the floor at Y zero.
   *
   * A `hairbrush` lies along `+Z` from its handle's butt: a paddle on its back
   * with its bristles up, a round one on its butt and bristles. The `hairdryer`
   * stands on its handle with its nozzle toward `+Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions; a brush also states its `head`.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHairCare.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHairCare.Affordance,
    AutoMovieArchetypeHairCare.Dimension
  > {
    return params.kind === "hairbrush"
      ? createHairbrush(params, seed)
      : createHairdryer(params, seed);
  }

  /**
   * The two kinds of tool:
   *
   * - `hairbrush`: a paddle or round brush.
   * - `hairdryer`: a handheld dryer.
   */
  export type Kind = "hairbrush" | "hairdryer";

  /**
   * Places and controls:
   *
   * - `grip`: the handle.
   * - `bristleFace`: the brush's working face, facing up.
   * - `powerSwitch`: the dryer's switch, sliding up the front of its handle.
   * - `powerSwitchPad`: the switch's front face, which the thumb pushes, moving
   *   with it.
   * - `nozzle`: the air outlet, pointing along `+Z`.
   * - `cordTail`: where the cord leaves the handle's foot.
   */
  export type Affordance =
    | "grip"
    | "bristleFace"
    | "powerSwitch"
    | "powerSwitchPad"
    | "nozzle"
    | "cordTail";

  /** A round brush's measurements, metres except `mass` in kilograms. */
  export type RoundBrushDimension =
    | "handleLength"
    | "handleWidth"
    | "handleThickness"
    | "headLength"
    | "headWidth"
    | "bristleLength"
    | "mass";

  /** A paddle brush's measurements, which add the paddle's thickness. */
  export type PaddleDimension = RoundBrushDimension | "headThickness";

  /** The dryer's measurements, metres except `mass` in kilograms. */
  export type DryerDimension =
    | "bodyDiameter"
    | "bodyLength"
    | "nozzleDiameter"
    | "nozzleLength"
    | "handleLength"
    | "handleWidth"
    | "handleDepth"
    | "switchTravel"
    | "mass";

  /**
   * Every measurement of either kind:
   *
   * - `handleLength`, `handleWidth`, `handleThickness`, `handleDepth`: the
   *   handle.
   * - `headLength`, `headWidth`, `headThickness`, `bristleLength`: the brush
   *   head; a round head's width is its barrel's diameter.
   * - `bodyDiameter`, `bodyLength`, `nozzleDiameter`, `nozzleLength`: the
   *   dryer's housing and nozzle.
   * - `switchTravel`: how far the switch slides.
   * - `mass`: the whole tool.
   *
   * The rest may be left out:
   *
   * - `bristleRadius`: a bristle's radius, one millimetre by default.
   * - `bristleSpacing`: from one bristle of a paddle's column to the next, 0.08 of
   *   the head's length by default.
   * - `handleSetback`: from the dryer's intake to the middle of its handle, 0.3 of
   *   the housing's length by default.
   * - `motorMass`: the motor's part of the dryer's mass in kilograms, 0.35 of it
   *   by default.
   */
  export type Dimension =
    | PaddleDimension
    | DryerDimension
    | "bristleRadius"
    | "bristleSpacing"
    | "handleSetback"
    | "motorMass";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAIR_CARE_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { hairbrush: {}, hairdryer: {} };

  /** One layout of each brush head and of the dryer. */
  export interface IReference {
    /** One paddle brush, which stands for the kind. */
    readonly hairbrush: Readonly<Record<PaddleDimension, number>> & {
      readonly head: "paddle";
    };

    /** One round brush. */
    readonly round: Readonly<Record<RoundBrushDimension, number>> & {
      readonly head: "round";
    };

    /** One authored dryer. */
    readonly hairdryer: Readonly<Record<DryerDimension, number>>;
  }

  /**
   * One layout for each, for display and for callers without a measured
   * specimen. The paddle brush's length, head and width and the round brush's
   * barrel are makers'; every other figure is authored. Pass it, or your own, to
   * {@link create}.
   */
  export const REFERENCE: IReference = HAIR_CARE_REFERENCE;

  /** Source position and optional scene ID of any kind. */
  export interface IShared {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `hairCare`. */
    id?: string;
  }

  /** A paddle brush's parameters. */
  export interface IPaddleParams
    extends IShared,
      Record<PaddleDimension, number> {
    /** Selects the brush. */
    kind: "hairbrush";

    /** A flat cushioned paddle. */
    head: "paddle";
    /** A bristle's radius, metres. */
    bristleRadius?: number;
    /** From one bristle of a column to the next, metres. */
    bristleSpacing?: number;
    /**
     * Bristles in each column across the cushion, from `-X` to `+X`; seven
     * columns of 5, 7, 9, 9, 9, 7 and 5 when left out.
     *
     * @minItems 1
     * @maxItems 26
     */
    bristleField?: readonly number[];
  }

  /** A round brush's parameters. */
  export interface IRoundParams
    extends IShared,
      Record<RoundBrushDimension, number> {
    /** Selects the brush. */
    kind: "hairbrush";

    /** A round barrel with bristles all round. */
    head: "round";
    /** A bristle's radius, metres. */
    bristleRadius?: number;
    /**
     * Rings of bristles along the barrel; 8 when left out.
     *
     * @type uint32
     * @minimum 2
     * @maximum 26
     */
    rings?: number;
    /**
     * Bristles of each ring; 12 when left out.
     *
     * @type uint32
     * @minimum 1
     */
    ringBristles?: number;
  }

  /** Either brush's parameters. */
  export type IBrushParams = IPaddleParams | IRoundParams;

  /** The dryer's parameters. */
  export interface IDryerParams extends IShared, Record<DryerDimension, number> {
    /** Selects the dryer. */
    kind: "hairdryer";
    /** From the intake to the middle of the handle, metres. */
    handleSetback?: number;
    /** The motor's part of the mass, kilograms. */
    motorMass?: number;
  }

  /** Any kind's parameters. */
  export type IParams = IBrushParams | IDryerParams;
}
