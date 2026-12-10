import type { IAutoMovieMotionEvent } from "./IAutoMovieMotionEvent";

/** An intent's timing. */
export interface IAutoMovieIntentTiming {
  /**
   * Full uncut duration in seconds; AutoMovieEngineSchedulePlace rejects
   * negative values.
   */
  duration: number;

  /**
   * The production refused the intent before placing it. The schedule keeps
   * its cursor and publishes no entry, anchor, cut or events for the intent.
   */
  refused?: true;

  /**
   * The name of the event in `events` at its contact or decisive instant.
   * AutoMovieEngineSchedulePlace places the contact where it places that event,
   * `start + event.time`, and keeps it when the event is no later
   * than the cut, so the contact, the event and a cut at the contact are one
   * instant in one arithmetic. A name no event bears is refused.
   */
  contact?: string;

  /**
   * Named instants in seconds from the action start. Callers
   * supply times within the duration. A selected cut is range-checked by the
   * scheduler.
   */
  events?: readonly IAutoMovieMotionEvent[];
}
