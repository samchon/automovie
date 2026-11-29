import type { IAutoMovieMotionEvent } from "./IAutoMovieMotionEvent";

/** An intent's timing. */
export interface IAutoMovieIntentTiming {
  /**
   * Full uncut duration in seconds; AutoMovieEngineSchedulePlace rejects
   * negative values.
   */
  duration: number;

  /**
   * The name of the event in `events` at its contact or decisive instant.
   * AutoMovieEngineSchedulePlace places the contact where it places that event,
   * `start + share * duration`, and keeps it when the event's share is no later
   * than a cut's, so the contact, the events and a cut at the contact are one
   * instant in one arithmetic. A name no event bears is refused.
   */
  contact?: string;

  /**
   * Named instants as shares of the full duration; omitted means none. Callers
   * supply valid shares: only a share selected as a cut is range-checked by the
   * scheduler.
   */
  events?: readonly IAutoMovieMotionEvent[];
}
