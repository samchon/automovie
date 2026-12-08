import type {
  IAutoMovieJointPose,
  IAutoMoviePrepareJointRotationProjection,
} from "@automovie/interface";

/**
 * A projector query's joint, or that joint paired with its raw composition
 * when the caller asked for the quaternion.
 */
export type IJointProjectionEvaluation =
  | IAutoMovieJointPose
  | IAutoMoviePrepareJointRotationProjection.IProjection;
