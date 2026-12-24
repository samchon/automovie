import type { IAutoMovieJointPose } from "@automovie/interface";

/** One named pose of joint angles. */
export interface IHumanCapturePoseEntry {
  /** Short pose identifier. */
  readonly name: string;

  /** Sparse joint angles in clinical degrees. */
  readonly joints: readonly IAutoMovieJointPose[];
}
