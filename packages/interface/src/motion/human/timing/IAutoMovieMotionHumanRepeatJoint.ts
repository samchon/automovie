import type { IAutoMovieMotionHumanJoints } from "../body/IAutoMovieMotionHumanJoints";

/**
 * Repeated clinical angle offsets for joints no effector goal places.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanRepeatJoint {
  /** The variant's tag: `joint`. */
  type: "joint";
  /**
   * The midcycle offsets before amplitude scaling, in degrees by bone.
   * Each tuple is `[flexion, abduction, twist]`.
   */
  angles: IAutoMovieMotionHumanJoints.Angles;

  /**
   * A second set of offsets in degrees by bone, reached three quarters into
   * each cycle. The negated set is reached at the first quarter. Both sets
   * share the cycle's amplitude. Missing bones contribute zero to a set.
   * The orbit starts and ends at zero added angles and rate. When absent,
   * `angles` swings out and back.
   */
  orbit?: IAutoMovieMotionHumanJoints.Angles;
}
