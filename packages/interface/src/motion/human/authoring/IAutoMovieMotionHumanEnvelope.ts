/**
 * How a shown shape comes and goes, by four instants in order.
 *
 * The weight is 0 until `onset`, 1 from `hold` to `offset` and 0 from `end`,
 * with minimum-jerk ramps between. A ramp of no length is a step, which only
 * the first or the last instant of the performance admits.
 *
 * @template Instant The instants the enclosing action names.
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanEnvelope<
  Instant extends string = string,
> {
  /** The instant the shape starts to show. */
  readonly onset: Instant;

  /** The instant it is fully there. */
  readonly hold: Instant;

  /** The instant it starts to go. */
  readonly offset: Instant;

  /** The instant it is gone. */
  readonly end: Instant;
}
