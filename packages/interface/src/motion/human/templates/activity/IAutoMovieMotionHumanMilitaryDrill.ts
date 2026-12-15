import type { IAutoMovieMotionHumanGesture } from "../../authoring/IAutoMovieMotionHumanGesture";
import type { IAutoMovieMotionHumanKick } from "./IAutoMovieMotionHumanKick";
import type { IAutoMovieMotionHumanPickUp } from "../interaction/IAutoMovieMotionHumanPickUp";
import type { IAutoMovieMotionHumanPunch } from "./IAutoMovieMotionHumanPunch";
import type { IAutoMovieMotionHumanTouch } from "../interaction/IAutoMovieMotionHumanTouch";
import type { IAutoMovieMotionHumanWeaponPresent } from "./IAutoMovieMotionHumanWeaponPresent";

/** The preset types of the drill rows. */
export namespace IAutoMovieMotionHumanMilitaryDrill {
  /**
   * The punch the `HOOK` and `UPPERCUT` presets fix: the technique and the hand
   * that throws it.
   */
  export type IPunchPreset = Pick<
    IAutoMovieMotionHumanPunch.IParams,
    "technique" | "hand"
  >;

  /**
   * The kick the `FRONT_KICK` preset fixes: the technique and the leg that
   * throws it.
   */
  export type IKickPreset = Pick<
    IAutoMovieMotionHumanKick.IParams,
    "technique" | "leg"
  >;

  /** The gesture the `AIM` preset fixes: the point held for a time. */
  export type IAimPreset = Pick<
    IAutoMovieMotionHumanGesture.IParams,
    "kind" | "hold"
  >;

  /**
   * The grip the `TAKE_FIRELOCK` and `SEIZE` presets fix: the part of the
   * musket taken and the hand that takes it.
   */
  export type IFirelockGripPreset = Pick<
    IAutoMovieMotionHumanPickUp.IParams,
    "handle" | "hand"
  >;

  /**
   * The presentation the `SHOULDER_ARMS` preset fixes: the carriage, the hand
   * and the number of hands.
   */
  export type IShoulderArmsPreset = Pick<
    IAutoMovieMotionHumanWeaponPresent.IPresent,
    "carriage" | "hand" | "hands"
  >;

  /**
   * The touch the `BITE_CARTRIDGE` preset fixes: the mouth as the target and
   * the end of the cartridge as the point.
   */
  export type IBiteCartridgePreset = Pick<
    IAutoMovieMotionHumanTouch.IParams,
    "target" | "point"
  >;

  /** The touch the `COVER_VENT` preset fixes: the fingertips held on the vent. */
  export type ICoverVentPreset = Pick<
    IAutoMovieMotionHumanTouch.IParams,
    "effector" | "kind"
  >;
}
