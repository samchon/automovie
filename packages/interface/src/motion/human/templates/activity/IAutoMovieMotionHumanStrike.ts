import type { IAutoMovieMotionHumanFootStrike } from "../../foot/IAutoMovieMotionHumanFootStrike";
import type { IAutoMovieMotionHumanKnee } from "../interaction/IAutoMovieMotionHumanKnee";
import type { IAutoMovieMotionHumanCloseStrike } from "./IAutoMovieMotionHumanCloseStrike";
import type { IAutoMovieMotionHumanKick } from "./IAutoMovieMotionHumanKick";
import type { IAutoMovieMotionHumanPunch } from "./IAutoMovieMotionHumanPunch";

/**
 * The parameter types of the Strike methods.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanStrike {
  /**
   * A punch preset: the technique and the hand a named punch fixes, such as the
   * jab (a straight with the lead hand). Spread into `punch`'s parameters with
   * the target; each value means what the punch's member of the same name
   * does.
   */
  export interface IPunchPreset {
    /** The punch's technique, as `IAutoMovieMotionHumanPunch.IParams.technique`. */
    technique: IAutoMovieMotionHumanPunch.Technique;

    /** The punching hand, as `IAutoMovieMotionHumanPunch.IParams.hand`. */
    hand: IAutoMovieMotionHumanPunch.Hand;
  }

  /**
   * A foot-strike preset: the technique and the leg a named foot strike fixes,
   * and the whole turn or the jump where the strike has one. Spread into
   * `footStrike`'s parameters with the target; each value means what the foot
   * strike's member of the same name does.
   */
  export interface IFootStrikePreset {
    /**
     * The foot strike's technique, as
     * `IAutoMovieMotionHumanFootStrike.IParams.technique`.
     */
    technique: IAutoMovieMotionHumanFootStrike.Technique;

    /** The striking leg, as `IAutoMovieMotionHumanFootStrike.IParams.leg`. */
    leg: IAutoMovieMotionHumanFootStrike.Leg;

    /**
     * A whole turn on the support ball before the strike, as
     * `IAutoMovieMotionHumanFootStrike.IParams.spin`; not fixed when absent.
     */
    spin?: boolean;

    /**
     * Off the floor at the contact, as
     * `IAutoMovieMotionHumanFootStrike.IParams.jump`; not fixed when absent.
     */
    jump?: boolean;
  }

  /**
   * A close-strike preset: the technique a named elbow or headbutt fixes and,
   * for an elbow, the arm. Spread into `closeStrike`'s parameters with the
   * target; each value means what the close strike's member of the same name
   * does.
   */
  export interface ICloseStrikePreset {
    /**
     * The close strike's technique, as
     * `IAutoMovieMotionHumanCloseStrike.IParams.technique`.
     */
    technique: IAutoMovieMotionHumanCloseStrike.Technique;

    /**
     * The striking arm, as `IAutoMovieMotionHumanCloseStrike.IParams.arm`; not
     * fixed when absent.
     */
    arm?: IAutoMovieMotionHumanCloseStrike.Arm;
  }

  /**
   * A kick preset: the technique and the leg a named kick fixes, such as the
   * teep (a push kick with the rear leg). Spread into `kick`'s parameters with
   * the target; each value means what the kick's member of the same name does.
   */
  export interface IKickPreset {
    /** The kick's technique, as `IAutoMovieMotionHumanKick.IParams.technique`. */
    technique: IAutoMovieMotionHumanKick.Technique;

    /** The kicking leg, as `IAutoMovieMotionHumanKick.IParams.leg`. */
    leg: IAutoMovieMotionHumanKick.Leg;
  }

  /**
   * A knee preset: the leg a named knee strike fixes, the lead knee or the rear
   * knee. Spread into `knee`'s parameters with the target.
   */
  export interface IKneePreset {
    /** The kneeing leg, as `IAutoMovieMotionHumanKnee.IParams.leg`. */
    leg: IAutoMovieMotionHumanKnee.Leg;
  }

  /**
   * The parameters a punch row leaves to the composition: the punch's
   * parameters without the technique and the hand its preset fixes.
   */
  export type IPunchRow = Omit<
    IAutoMovieMotionHumanPunch.IParams,
    keyof IPunchPreset
  >;

  /**
   * The parameters a foot-strike row leaves to the composition: the foot
   * strike's parameters without the technique, the leg, the turn and the jump
   * its preset fixes.
   */
  export type IFootStrikeRow = Omit<
    IAutoMovieMotionHumanFootStrike.IParams,
    keyof IFootStrikePreset
  >;

  /**
   * The parameters a close-strike row leaves to the composition: the close
   * strike's parameters without the technique and the arm its preset fixes.
   */
  export type ICloseStrikeRow = Omit<
    IAutoMovieMotionHumanCloseStrike.IParams,
    keyof ICloseStrikePreset
  >;

  /**
   * The parameters a kick row leaves to the composition: the kick's parameters
   * without the technique and the leg its preset fixes.
   */
  export type IKickRow = Omit<
    IAutoMovieMotionHumanKick.IParams,
    keyof IKickPreset
  >;

  /**
   * The parameters a knee row leaves to the composition: the knee's parameters
   * without the leg its preset fixes.
   */
  export type IKneeRow = Omit<
    IAutoMovieMotionHumanKnee.IParams,
    keyof IKneePreset
  >;
}
