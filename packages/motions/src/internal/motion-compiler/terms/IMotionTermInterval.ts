/**
 * The instants a term holds between, on its operation's phase clock.
 *
 * TrajOpt's `first_step` and `last_step`, inclusive at both ends. Equal names
 * state a single instant.
 */
export interface IMotionTermInterval<Instant extends string = string> {
  /** The term begins to hold. */
  readonly start: Instant;

  /** The term holds for the last time. */
  readonly end: Instant;
}
