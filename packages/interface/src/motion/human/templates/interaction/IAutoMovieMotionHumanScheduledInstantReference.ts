/**
 * An instant read from a named event of an action or cue.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanScheduledInstantReference {
  /** Discriminant of the event reference. */
  type: "reference";

  /** Never present: a reference states no film seconds. */
  seconds?: never;
  /** Action or cue id supplying the reference event. */
  of: string;
  /** Reference event name; omitted uses the referenced action's default event. */
  event?: string;
  /** Zero-based occurrence index of a repeated event; defaults to 0. */
  index?: number;
  /** Signed seconds added to the reference instant; defaults to zero. */
  offset?: number;
}
