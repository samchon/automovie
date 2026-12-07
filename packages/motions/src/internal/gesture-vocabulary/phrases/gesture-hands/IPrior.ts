import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * What the gesture is at a second before its arms: the posture, the hands'
 * requests and the transport's share.
 */
export interface IPrior {
  /**
   * The posture before the arms.
   */
  posture: IAutoMovieMotionHumanPosture;
  /**
   * Each moving hand's request on the stroke's goal.
   */
  requests: IAutoMovieMotionHumanArmTarget.ISided[];
  /**
   * The transport's share, 0 at rest and 1 on the stroke.
   */
  envelope: number;
}
