import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";

/** What every prepared track holds: its window and its weights. */
export interface IAutoMovieMotionHumanPreparedTrackBase {
  /** The action second it starts to write. */
  start: number;

  /** The action second it stops. */
  end: number;

  /** Its weight over the motion beneath, width 1; 1 when absent. */
  weight?: IAutoMovieMotionHumanPreparedCurve;

  /**
   * A second weight, multiplied with the first: how the performance lays a
   * whole action or layer over another, width 1; 1 when absent.
   */
  mask?: IAutoMovieMotionHumanPreparedCurve;

  /**
   * Its live input's place in the motion's list, taken as the tracks are
   * ordered; none for a track that reads no input.
   */
  source?: number;
}
