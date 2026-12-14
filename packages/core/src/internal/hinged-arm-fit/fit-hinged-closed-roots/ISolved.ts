import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * The chosen candidate, in the records the swivel pose and the score issued.
 */
export interface ISolved {
  /**
   * The upper bone's local rotation, the swivel pose's own record.
   */
  upper: IAutoMovieQuaternion;

  /**
   * The hinged bone's local rotation, the swivel pose's own record.
   */
  lower: IAutoMovieQuaternion;

  /**
   * The upper joint's clinical record, as the score read it.
   */
  joint: IAutoMovieJointPose;

  /**
   * The chosen swivel, degrees.
   */
  swivel: number;

  /**
   * The chosen hinge branch.
   */
  branch: number;

  /**
   * The reach's shortfall on that branch, metres.
   */
  shortfall: number;
}
