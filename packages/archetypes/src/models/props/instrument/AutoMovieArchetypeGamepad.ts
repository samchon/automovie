import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { GAMEPAD_UNITS } from "../../../internal/gamepad/GAMEPAD_UNITS";
import { createGamepadArchetype } from "../../../internal/gamepad/createGamepadArchetype";

/** Declares a dual-handle game controller with sticks and triggers. */
export namespace AutoMovieArchetypeGamepad {
  /**
   * Declare a controller lying flat with its triggers toward `+Z`, its left
   * side toward `+X`, and its handles running back toward the player.
   *
   * @param params Source location, optional scene ID and every dimension.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createGamepadArchetype(params, seed);
  }

  /**
   * - `leftGrip`, `rightGrip`: the handles.
   * - `leftStick`, `rightStick`: thumb pads on the stick caps, tilted by the
   *   `…StickPitch` and `…StickRoll` hinges.
   * - `dPad`, `faceButtons`: thumb areas on the left and right.
   * - `dPadUp` to `dPadRight`, `buttonNorth` to `buttonEast`: the cross's arms
   *   and the face buttons, each pressed alone.
   * - `leftTrigger`, `rightTrigger`: the trigger hinges on the front edge, and
   *   `…TriggerFace` where a finger pulls each down.
   */
  export type Affordance =
    | "leftGrip"
    | "rightGrip"
    | "leftStick"
    | "rightStick"
    | "leftStickPitch"
    | "rightStickPitch"
    | "leftStickRoll"
    | "rightStickRoll"
    | "dPad"
    | "faceButtons"
    | "dPadUp"
    | "dPadDown"
    | "dPadLeft"
    | "dPadRight"
    | "buttonNorth"
    | "buttonSouth"
    | "buttonWest"
    | "buttonEast"
    | "leftTrigger"
    | "rightTrigger"
    | "leftTriggerFace"
    | "rightTriggerFace";

  /**
   * What the author measures, and what the compiler reads from it: how far a
   * stick stands from the middle of the pad or the buttons, across
   * (`controlAcross`), along the body (`controlAlong`) and in all
   * (`controlGap`), the height a stick keeps when it is tilted (`stickRise`),
   * the angle left to level (`stickLean`), and how far one edge of its cap then
   * lies below the other (`stickDip`).
   */
  export type Dimension =
    | AuthoredDimension
    | "controlAcross"
    | "controlAlong"
    | "controlGap"
    | "stickRise"
    | "stickLean"
    | "stickDip";

  /**
   * Sizes in metres, the stick's tilt either way and the trigger's pull in
   * degrees, and the mass in kilograms.
   */
  export type AuthoredDimension =
    | "width"
    | "bodyDepth"
    | "bodyHeight"
    | "gripDiameter"
    | "gripLength"
    | "stickDiameter"
    | "stickHeight"
    | "stickSpread"
    | "stickTilt"
    | "dPadSize"
    | "buttonDiameter"
    | "buttonTravel"
    | "controlSpread"
    | "triggerWidth"
    | "triggerLength"
    | "triggerTravel"
    | "mass";

  /** Source location, optional scene ID and every authored dimension. */
  export interface IParams extends Record<AuthoredDimension, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GAMEPAD_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One authored controller; not measured. */
  export const REFERENCE = {
    width: 0.15,
    bodyDepth: 0.065,
    bodyHeight: 0.035,
    gripDiameter: 0.038,
    gripLength: 0.065,
    stickDiameter: 0.018,
    stickHeight: 0.012,
    stickSpread: 0.06,
    stickTilt: 20,
    dPadSize: 0.022,
    buttonDiameter: 0.008,
    buttonTravel: 0.002,
    controlSpread: 0.045,
    triggerWidth: 0.025,
    triggerLength: 0.018,
    triggerTravel: 20,
    mass: 0.25,
  } as const satisfies Readonly<Record<AuthoredDimension, number>>;
}
