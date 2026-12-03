import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";

/** A prop's articulation moved by a motion. */
export interface IAutoMovieMotionHumanPreparedDrive {
  /** The prop. */
  prop: string;

  /** Its articulation. */
  articulation: string;

  /** The travel, radians or metres as the articulation declares, width 1. */
  travel: IAutoMovieMotionHumanPreparedCurve;
}
