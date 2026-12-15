/**
 * A named instant on the action's local clock, such as a footfall or impact.
 * An author can cut at the event by name or align another action to it.
 * Placing the action adds its start time to the event's local time.
 */
export interface IAutoMovieMotionEvent {
  /** Event name within its action, such as `rightToeOff` or `impact`. */
  name: string;

  /** Seconds from the action's start, including both zero and its end. */
  time: number;
}
