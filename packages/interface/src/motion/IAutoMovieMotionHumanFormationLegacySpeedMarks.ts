import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";

/** Speed marks saved without their tag. */
export interface IAutoMovieMotionHumanFormationLegacySpeedMarks {
  /** Absent from untagged speed marks. */
  type?: never;

  /** The speed marks, in film order. */
  marks: readonly IAutoMovieMotionHumanFormation.IMark[];

  /** Absent from untagged speed marks. */
  speed?: never;
}
