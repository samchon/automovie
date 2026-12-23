import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionHumanStrikingQuality } from "./IAutoMovieMotionHumanStrikingQuality";

/**
 * Stage a round or push kick through a chamber, contact and recoil.
 *
 * The round kick aims the lower shin at the target and the push kick aims the
 * ball of the foot. Both hands hold the guard. A round kick may turn and raise
 * the heel of its supporting foot within the rig's joint ranges. That foot
 * bears on its ball while the kicking leg leaves the floor.
 *
 * The plan names `chamber`, `impact` and `recovered`. A committed strike at a
 * performer stops at the first contact resolved by the performance, which can
 * occur before the planned `impact`. The delivery and recoil vary with skill
 * and seed using the timing ranges from Gavagan and Sayers (2017).
 *
 * A target of kind `none` kicks the virtual opponent at the line's height and
 * the kick's own range, and publishes `extended` instead of a contact; the
 * round kick pivots the support foot on its ball, heel raised, and returns
 * it. To redirect an ongoing kick, place the cut before `chamber`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanKick {
  /** Parameters. */
  export interface IParams {
    /**
     * The technique: the round kick with the shin, or the push kick (teep) with
     * the ball of the foot.
     */
    technique: IAutoMovieMotionHumanKick.Technique;

    /**
     * Which leg: the stance's lead or rear; rear for a round kick and lead for
     * a push kick when absent.
     */
    leg?: IAutoMovieMotionHumanKick.Leg;

    /** What it strikes. */
    at: IAutoMovieMotionTarget;

    /** Declared accuracy; `hit` when absent. */
    accuracy?: IAutoMovieMotionHumanStrikingQuality.Accuracy;

    /**
     * Share of the delivery shown before returning. Omit for a committed kick.
     * A feint takes a share above zero and at most the chamber's share (about
     * 0.66). A value outside that range is refused on `feint`.
     *
     * @exclusiveMinimum 0
     */
    feint?: number;

    /**
     * How it is performed (`IAutoMovieMotionManner`): its effort, intensity,
     * pace and variation; neutral when absent.
     */
    manner?: IAutoMovieMotionManner;
  }

  /**
   * The technique: the round kick with the shin, or the push kick (teep) with
   * the ball of the foot.
   */
  export type Technique = "round" | "push";

  /** The kicking leg: the stance's lead leg or its rear leg. */
  export type Leg = "lead" | "rear";
}
