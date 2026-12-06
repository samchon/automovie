import type { IAutoMovieJointPose } from "@automovie/interface";

/*
 * Shared rig pose inputs and independently owned results for quadrupeds.
 */
/** Generic joint coordinates, degrees, with null meaning neutral. */
export type QuadrupedPosePlanRotation = Pick<
  IAutoMovieJointPose,
  "flexion" | "abduction" | "twist"
>;
