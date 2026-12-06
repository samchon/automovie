import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * A joint at clinical zero.
 */
export const REST_JOINT: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist"> =
  { flexion: 0, abduction: 0, twist: 0 };
