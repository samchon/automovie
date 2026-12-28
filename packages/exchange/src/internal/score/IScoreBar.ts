import type { IScoreBeatRun } from "./IScoreBeatRun";

/** One bar of a score, as its beats are placed. */
export interface IScoreBar {
  /** Tick it starts at. */
  readonly tick: number;

  /** Ticks it lasts. */
  readonly length: number;

  /** The number or name printed on it; null when none is written. */
  readonly name: string | null;

  /** Counts in each beat of its meter; null for a bar without a meter. */
  readonly beats: readonly number[] | IScoreBeatRun | null;

  /** Its meter's note value of a count. */
  readonly denominator: number;

  /**
   * Ticks a pickup bar is short of a full one, before its start, as music21's
   * `Measure.padAsAnacrusis` sets `paddingLeft`; 0 for any other bar.
   */
  readonly padding: number;
}
