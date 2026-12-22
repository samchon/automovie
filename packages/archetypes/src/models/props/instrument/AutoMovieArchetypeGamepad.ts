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
   * - `leftTrigger`, `rightTrigger`: the finger triggers on the front edge.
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
    | "leftTrigger"
    | "rightTrigger";

  /** Sizes in metres and the mass in kilograms. */
  export type Dimension =
    | "width"
    | "bodyDepth"
    | "bodyHeight"
    | "gripDiameter"
    | "gripLength"
    | "stickDiameter"
    | "stickHeight"
    | "stickSpread"
    | "dPadSize"
    | "buttonDiameter"
    | "controlSpread"
    | "triggerWidth"
    | "triggerTravel"
    | "mass";

  /** Source location, optional scene ID and every dimension. */
  export interface IParams extends Record<Dimension, number> {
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

  /** One authored controller in metres and kilograms; not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    width: 0.15,
    bodyDepth: 0.065,
    bodyHeight: 0.035,
    gripDiameter: 0.038,
    gripLength: 0.05,
    stickDiameter: 0.018,
    stickHeight: 0.012,
    stickSpread: 0.06,
    dPadSize: 0.022,
    buttonDiameter: 0.008,
    controlSpread: 0.045,
    triggerWidth: 0.025,
    triggerTravel: 0.004,
    mass: 0.25,
  };
}
