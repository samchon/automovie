import type {
  IAutoMovieJointPose,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read a child's displacement from its parent joint's angles. */
export type NeutralChildDirection = (
  angles: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">,
) => IAutoMovieVector3;
