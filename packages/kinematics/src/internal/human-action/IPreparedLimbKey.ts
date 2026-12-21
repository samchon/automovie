import type {
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export interface IPreparedLimbKey {
  readonly filmSecond: number;
  readonly side?: "left" | "right";
  /** Solved joint poses for the active limb and any declared recourse bones. */
  readonly joints: readonly IAutoMovieJointPose[];
  /** Observed limb diagnostics at this decisive key. */
  readonly observation: Reader.ILimb;
}
