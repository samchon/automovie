import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * What a candidate reads of its mid rotation alone, read once per rotation
 * record.
 */
export interface IHingedMid {
  /**
   * Its clinical angles.
   */
  joint: IAutoMovieJointPose;

  /**
   * Their ROM overshoot, degrees.
   */
  overshoot: number;

  /**
   * Their clinical effort.
   */
  effort: number;

  /**
   * Degrees the mid joint turns from the reference pose's; 0 without one.
   */
  turned: number;
}
