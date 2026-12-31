import type { IScoreBeatRun } from "./IScoreBeatRun";

/** A meter with its beats counted. */
export interface IScoreMeter {
  /** Counts per bar, the sum of the groups when they are written. */
  readonly numerator: number;

  /** Note value of a count. */
  readonly denominator: number;

  /** Counts of each written group; null for one number. */
  readonly groups: readonly number[] | null;

  /** Counts in each beat. They add up to `numerator`. */
  readonly beats: readonly number[] | IScoreBeatRun;

  /** Whether the file leaves open how the bar beats. */
  readonly ambiguous: boolean;
}
