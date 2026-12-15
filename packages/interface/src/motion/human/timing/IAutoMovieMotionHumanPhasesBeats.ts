/** A music clock's beats (`AutoMovieMotionHumanPhases.beats`), action seconds. */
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
