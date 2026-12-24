/**
 * A music clock's beats (`AutoMovieMotionHumanPhases.beats`), action seconds.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesBeats {
  /** Every beat's second, in order. */
  beats: readonly number[];

  /** Every bar's first beat, seconds, in order. */
  bars: readonly number[];

  /** Every accented beat's second, in order. */
  accents: readonly number[];

  /** Each phase length between consecutive beats, seconds, in order. */
  spans: readonly number[];
}
