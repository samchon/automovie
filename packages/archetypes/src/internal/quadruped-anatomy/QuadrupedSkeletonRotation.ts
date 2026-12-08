import type { IAutoMovieJointPose } from "@automovie/interface";

/** Local degree rotations without borrowing a humanoid bone slot. */
export type QuadrupedSkeletonRotation = Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">;
