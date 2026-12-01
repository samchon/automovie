import type { IAutoMovieMotionHumanJoints } from "./IAutoMovieMotionHumanJoints";

/**
 * Clinical angles swung out and back each cycle over the posture beneath (a
 * nod, a head shake, a beckoning curl), for parts no effector goal places.
 */
export interface IAutoMovieMotionHumanRepeatJoint {
  /** The variant's tag: `joint`. */
  type: "joint";
  /**
   * The angles at the turn of each cycle, degrees by bone, each bone's
   * `[flexion, abduction, twist]`, added to what the posture holds.
   */
  angles: IAutoMovieMotionHumanJoints.Angles;

  /**
   * A second set of angles, degrees by bone as `angles`, swung a quarter
   * cycle after `angles`, so each cycle circles through both sets (a neck
   * roll: flexion, then side bend) and returns to the posture beneath at its
   * end with a continuous rate. The stroke goes out and back along `angles`
   * alone when absent.
   *
   * @todo Not implemented: a stroke given `orbit` throws until its body
   *   lands.
   */
  orbit?: IAutoMovieMotionHumanJoints.Angles;
}
