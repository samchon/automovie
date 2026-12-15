import type { IAutoMovieMotionEvent } from "./IAutoMovieMotionEvent";

/** An intent's timing. */
export interface IAutoMovieIntentTiming {
  /** Full uncut duration in seconds. The scheduler rejects negative values. */
  duration: number;

  /**
   * The name of the event in `events` at its contact or decisive instant.
   * The scheduler places the contact at `start + event.time` and keeps it
   * through a cut at that instant. An earlier cut removes the contact.
   * The scheduler rejects a name that matches no event.
   */
  contact?: string;

  /**
   * Named instants in seconds from the action start. Callers
   * supply times within the duration. A selected cut is range-checked by the
   * scheduler.
   */
  events?: readonly IAutoMovieMotionEvent[];
}
