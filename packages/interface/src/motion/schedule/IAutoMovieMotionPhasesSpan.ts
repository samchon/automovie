/**
 * The seconds between two instants of the same phases.
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionPhasesSpan<Instant extends string = string> {
  /** The instant the span opens at. */
  start: Instant;

  /** The instant it closes at, no earlier than `start`. */
  end: Instant;
}
