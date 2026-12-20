import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** Compose a clinical joint record on one prepared basis. */
export type IJointComposer = (
  joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
) => IAutoMovieQuaternion;
