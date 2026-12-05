import type { IAutoMovieMotionEvent } from "@automovie/interface";

/**
 * The rolls, the seconds and the cues.
 */
export interface IStopDropRollTimeline {
  /**
   * The whole rolls.
   */
  rolls: number;

  /**
   * The action's seconds.
   */
  duration: number;

  /**
   * The action's cues.
   */
  events: IAutoMovieMotionEvent[];
}
