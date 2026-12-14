import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One clinical axis of a joint on its rest frame.
 */
export interface IClinicalAxis {
  /**
   * The joint's coordinate on it.
   */
  read: (joint: IAutoMovieJointPose) => number | null;

  /**
   * The joint with that coordinate replaced.
   */
  moved: (joint: IAutoMovieJointPose, value: number) => IAutoMovieJointPose;

  /**
   * The rig's axis.
   */
  direction: (basis: IAutoMovieJointAxes) => IAutoMovieVector3;

  /**
   * The clinical reading of a rig angle, degrees; an axis without a frame reads
   * the rig angle itself.
   */
  clinical: (angle: number) => number;

  /**
   * The rig angle of a clinical reading, degrees, null at rest.
   */
  rig: (clinical: number | null) => number | null;

  /**
   * The clinical reading of the rig angles 0 and 180.
   */
  zero: number;
  half: number;
}
