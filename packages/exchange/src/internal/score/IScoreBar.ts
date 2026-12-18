/** One bar of a score, as its beats are placed. */
export interface IScoreBar {
  /** Tick it starts at. */
  readonly tick: number;

  /** Ticks it lasts. */
  readonly length: number;

  /** Its meter's beats per bar; with `groups`, their sum. */
  readonly numerator: number;

  /** Its meter's note value of a beat. */
  readonly denominator: number;

  /** An added meter's groups, such as 3 and 2 of 3+2/8; null for one number. */
  readonly groups: readonly number[] | null;

  /**
   * Ticks a pickup bar is short of a full one, before its start, as music21's
   * `Measure.padAsAnacrusis` sets `paddingLeft`; 0 for any other bar.
   */
  readonly padding: number;
}
