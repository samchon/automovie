import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";

/**
 * Stage a knee strike from a supported stance.
 *
 * The knee moves toward the target as the trunk leans back. The other foot
 * supports the body and bears on its ball when the heel rises. Both hands stay
 * at the guard for a point or prop target. For a performer target the hands
 * reach to the partner during the lift, and the performance may stop the
 * striking leg at its first resolved contact.
 *
 * `impact` uses the round kick's chamber timing and `recovered` follows its
 * recoil (Gavagan and Sayers 2017). Skill and seed vary both durations. A
 * target of kind `none` is refused on `at`. Supply a performer, prop or point.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanKnee {
  /** Parameters. */
  export interface IParams {
    /** What it strikes. */
    at: IAutoMovieMotionTarget;

    /** The stance's lead or rear leg. The rear leg strikes when omitted. */
    leg?: IAutoMovieMotionHumanKnee.Leg;

    /**
     * How it is performed (`IAutoMovieMotionManner`): its effort, intensity,
     * pace and variation; neutral when absent.
     */
    manner?: IAutoMovieMotionManner;
  }

  /** The kneeing leg: the stance's lead leg or its rear leg. */
  export type Leg = "lead" | "rear";
}
