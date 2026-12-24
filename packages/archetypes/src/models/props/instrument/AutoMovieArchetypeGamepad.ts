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
   * What the author measures, and three places that follow the body by authored
   * shares where they are left out, metres: how far the sticks stand behind the
   * body's middle (`stickBack`), how far the d-pad and the face buttons lie ahead
   * of it (`controlAhead`), and a trigger's greatest height (`triggerHeight`).
   */
  export type Dimension =
    | AuthoredDimension
    | "stickBack"
    | "controlAhead"
    | "triggerHeight";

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
    /** The sticks' distance behind the body's middle; a fifth of its depth. */
    stickBack?: number;
    /** The d-pad's and buttons' distance ahead of it; 0.15 of its depth. */
    controlAhead?: number;
    /** A trigger's greatest height; 0.36 of the body's. */
    triggerHeight?: number;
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
