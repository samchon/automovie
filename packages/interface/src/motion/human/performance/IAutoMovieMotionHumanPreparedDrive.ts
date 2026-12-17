import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";

/** A prop's articulation moved by a motion. */
export interface IAutoMovieMotionHumanPreparedDrive {
  /** The prop. */
  prop: string;

  /** Its articulation. */
  articulation: string;

  /** Width-one travel in unwrapped degrees for turns or metres for translations. */
  travel: IAutoMovieMotionHumanPreparedCurve;
}
