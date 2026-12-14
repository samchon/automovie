import type { IAutoMovieJointPose } from "@automovie/interface";

export type IJointRotation = Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">;
