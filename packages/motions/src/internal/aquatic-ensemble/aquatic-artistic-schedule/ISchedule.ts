import type { IAutoMovieMotionEvent, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * The figure's marks, its cues and the flyer's support windows.
 */
export interface ISchedule {
  /**
   * The flyer's bases; none for another role.
   */
  bases: readonly [string, string] | undefined;

  /** The delay applied to the figure and scull, seconds. */
  lag: number;

  /**
   * The support scull's start, seconds.
   */
  vertical: number;

  /**
   * The figure's peak, seconds.
   */
  high: number;

  /**
   * The return's start, seconds.
   */
  back: number;

  /**
   * The grip's start, seconds.
   */
  gripStart: number;

  /**
   * The grip's end, seconds.
   */
  gripEnd: number;

  /**
   * The figure's cues.
   */
  events: IAutoMovieMotionEvent[];

  /**
   * The flyer's feet borne on its bases' palms.
   */
  contacts: IAutoMovieMotionHumanContactWindow[];
}
