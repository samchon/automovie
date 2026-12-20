import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What each candidate reads besides the hint's side, shared with its lazy exact
 * score.
 */
export interface IHingedReading {
  /**
   * The root's clinical angles; absent where its range read its rotation alone
   * and nothing needed them yet.
   */
  joint: IAutoMovieJointPose | undefined;

  /**
   * Completed world frame preceding the lower articulation, for this exact
   * upper candidate.
   */
  above: IAutoMovieQuaternion | undefined;

  /**
   * The mid joint's place, world metres; absent when task priority never reads
   * it.
   */
  mid: IAutoMovieVector3 | undefined;

  /**
   * The mid bone's world rotation.
   */
  lowerWorld: IAutoMovieQuaternion | undefined;

  /**
   * Actual clinical effort for continuous-cost policy; unused zero in
   * task-priority mode.
   */
  effort: number;

  /**
   * The ROM overshoot of both joints plus the obstruction, degrees.
   */
  overshoot: number;

  /**
   * Actual weighted reference turn for continuous-cost policy; task-priority
   * reads it lazily.
   */
  turned: number;

  /**
   * Fixed branch's lower-reference turn, for lazy task-priority comparison.
   */
  midTurn: number;
}
