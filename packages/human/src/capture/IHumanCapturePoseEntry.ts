import type { IAutoMovieJointPose } from "@automovie/interface";

/** One named pose in the Campaign 5 visual-debugging pose matrix. */
export interface IHumanCapturePoseEntry {
  /** Short pose identifier. */
  readonly name: string;

  /** Keep added joint controls after all historical close-up indices. */
  readonly supplemental?: boolean;

  /** Sparse joint angles in clinical degrees. */
  readonly joints: readonly IAutoMovieJointPose[];
}
