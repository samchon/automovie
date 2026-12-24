import type { IAutoMovieMotionHumanClimbLadder } from "../templates/locomotion/IAutoMovieMotionHumanClimbLadder";

/**
 * A ladder climbed rung by rung, with the access onto or off a landing.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseClimbLadder {
  /** The variant's tag. */
  type: "ladder";

  /** The ladder's prop subject. */
  ladder: string;

  /** Select the model's numbered crossbars and side supports. Defaults to the standard ladder sites. */
  holds?: IAutoMovieMotionHumanBaseClimbLadder.IHolds;

  /** First hand and foot of the ipsilateral cycle. */
  lead?: "left" | "right";

  /**
   * Largest initial turn toward the ladder in degrees.
   *
   * @minimum 0
   * @maximum 90
   */
  facing?: number;

  /**
   * Rungs climbed, a whole number other than 0; negative climbs down.
   *
   * @multipleOf 1
   */
  rungs: number;

  /** The landing stepped onto or off; none when absent. */
  landing?: IAutoMovieMotionHumanClimbLadder.ILanding;

  /** Whether the hands hold the rungs or the rails; `rungs` when absent. */
  grips?: "rungs" | "rails";
}

export namespace IAutoMovieMotionHumanBaseClimbLadder {
  /** Site names in the fixed prop's frame. */
  export interface IHolds {
    /** Prefix followed by consecutive decimal indices starting at one. */
    readonly prefix: string;
    /** The two rail sites, in either order. */
    readonly rails: readonly [string, string];
  }
}
