import type { IAutoMovieJointPose } from "@automovie/interface";

/** The three local degree coordinates, independent of a humanoid bone name. */
export type ArticulatedRotation = Pick<
  IAutoMovieJointPose,
  "flexion" | "abduction" | "twist"
>;
