import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareGamepadPart } from "../../../internal/device-forms/declareGamepadPart";
import { GAMEPAD_BUILD } from "../../../internal/gamepad/GAMEPAD_BUILD";
import { GAMEPAD_COLORS } from "../../../internal/gamepad/GAMEPAD_COLORS";
import { GAMEPAD_UNITS } from "../../../internal/gamepad/GAMEPAD_UNITS";
import { createGamepadArchetype } from "../../../internal/gamepad/createGamepadArchetype";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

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
    const { detail, ...own } = params;
    return dressModel(
      createGamepadArchetype(own, seed),
      detail,
      PROP_DETAILS.gamepad,
    );
  }

  /**
   * A controller as a composable part, at the sizes of {@link REFERENCE} where the author
   * states no other.
   *
   * Every arm of the cross and every face button is a control and a site by its name of
   * {@link Affordance}. Each stick pitches and rolls by itself, and so does each trigger.
   * The reference mass holds for the reference sizes, and any other controller weighs by its
   * matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGamepadPart(params, REFERENCE, { ...BUILD, ...params.build });
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole controller, kilograms. */
    readonly kg?: number;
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
    | `${"dPadUp" | "dPadDown" | "dPadLeft" | "dPadRight" | "buttonNorth" | "buttonSouth" | "buttonWest" | "buttonEast"}Push`
    | "leftTrigger"
    | "rightTrigger"
    | "leftTriggerFace"
    | "rightTriggerFace";

  /**
   * What the author measures, and three places that follow the body by
   * estimated shares where they are left out, metres: how far the sticks stand
   * behind the body's middle (`stickBack`), how far the d-pad and the face
   * buttons lie ahead of it (`controlAhead`), and a trigger's greatest height
   * (`triggerHeight`).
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
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Record<AuthoredDimension, number> {
    /** How it is made, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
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

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One controller; its sizes are estimates. */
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

  /** One section of a trigger. */
  export interface ITriggerSection {
    /** Its height, of the trigger's greatest. */
    tall: IAutoMovieModelDeclaration.IExpression<never>;

    /** Height of its middle, of the body's. */
    middle: number;
  }

  /** The section where a finger pulls the trigger. */
  export interface ITriggerCrest extends ITriggerSection {
    /** How far it lies from the hinge, of the trigger's length. */
    along: number;
  }

  /** The sections of a trigger. */
  export interface ITrigger {
    /** At its hinge. */
    root: ITriggerSection;

    /** Where a finger pulls it. */
    crest: ITriggerCrest;

    /** At its tip. */
    tip: ITriggerSection;
  }

  /** How a controller is made, in shares of the named size. */
  export interface IBuild {
    /** The sections of a trigger from its hinge to its tip. */
    trigger: ITrigger;

    /** Width and depth of the body's upper and lower faces, of its greatest. */
    edge: number;

    /** Height at which the body reaches its greatest width, of its own. */
    lower: number;

    /** Height at which it begins to draw in again, of its own. */
    upper: number;

    /** The cut of the body's corners, of its depth. */
    corner: number;

    /** Where a handle begins in the body, of the way from the middle to where it ends. */
    handleRoot: number;

    /** Diameter of the rim round a stick, in cap diameters. */
    ring: number;

    /** Diameter of the opening within it, in cap diameters. */
    ringBore: number;

    /** Height of the rim, of the body's. */
    ringHeight: number;

    /** Diameter of the ball a stick turns on, of its cap's. */
    gimbal: number;

    /** Diameter of a stick's shaft, of its cap's. */
    shaft: number;

    /** Height of a stick's cap, of the stick's. */
    cap: number;

    /** How far a key or button stands over the body, of the body's height. */
    key: number;

    /** Width of the cross's arms and of its hub, of its size. */
    arm: number;

    /** Room between the hub and an arm, of the cross's size. */
    armGap: number;

    /** The cut of an arm's edges, of the body's height. */
    armBevel: number;

    /** Height of the hub, of the body's. */
    hubHeight: number;

    /** The cut of the hub's edges, of the body's height. */
    hubBevel: number;

    /** How far a face button stands from the middle of the four, in its diameters. */
    buttonSpread: number;

    /** How far a trigger's hinge lies ahead of the middle, of the body's depth. */
    triggerRoot: number;

    /** The cut of a trigger's edges, of its height. */
    triggerCorner: number;

    /** Width of the face a finger pulls, of the trigger's. */
    faceWidth: number;

    /** Length of that face, of the trigger's. */
    faceLength: number;
  }

  /**
   * The making of a controller whose author states none. The sizes are
   * estimates that an author can state over.
   */
  export const BUILD: Readonly<IBuild> = GAMEPAD_BUILD;

  /**
   * What of a controller has a color of its own:
   *
   * - `body`: the body.
   * - `handle`: the handles.
   * - `ring`: the rims.
   * - `stick`: the sticks.
   * - `cap`: their caps.
   * - `hub`: the cross's hub.
   * - `arm`: its arms.
   * - `button`: the face buttons.
   * - `trigger`: the triggers.
   */
  export type Colored =
    | "body"
    | "handle"
    | "ring"
    | "stick"
    | "cap"
    | "hub"
    | "arm"
    | "button"
    | "trigger";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = GAMEPAD_COLORS;
}
