import type { IAutoMovieMotionEvent } from "@automovie/interface";
import type { IHumanTrickFigureAt } from "./IHumanTrickFigureAt";

/**
 * The figures' starts, the ride's length, its cues and its reader.
 */
export interface IHumanTrickSchedule {
  /**
   * Each figure's start, seconds.
   */
  starts: number[];

  /**
   * The ride's seconds.
   */
  duration: number;

  /**
   * Each figure's cue where its transfer ends.
   */
  events: IAutoMovieMotionEvent[];

  /**
   * The figure and share at a second.
   * Parameter t: Seconds into the ride.
   * Returns: The figure and its transfer's share.
   */
  at(t: number): IHumanTrickFigureAt;
}
