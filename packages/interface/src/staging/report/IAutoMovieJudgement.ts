import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagingOutcome } from "./IAutoMovieStagingOutcome";
import type { IAutoMovieStagingOutcomeUndecided } from "./IAutoMovieStagingOutcomeUndecided";

/** When a predicate is true over an interval. */
export interface IAutoMovieJudgement {
  /**
   * They cover the interval in order and without a gap, or the part of it up to
   * `first` when that alone was asked.
   */
  readonly windows: readonly IAutoMovieJudgement.IWindow[];

  /**
   * The first second at which it is true for certain. It is never later than the real
   * one and at most the tolerance of time earlier, and there no measure misses its
   * bound by more than a quarter of its tolerance. Open windows may stand before it,
   * and an error of the kind `undecided` then names the first of them. `null` when it
   * is true for certain at no second or when it was not asked.
   */
  readonly first: number | null;
}
export namespace IAutoMovieJudgement {
  /** A part of the time with one answer. */
  export interface IWindow {
    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /** `met` where it is true. */
    readonly outcome: IAutoMovieStagingOutcome;

    /** Local misses without a readable time alongside the reported outcome. */
    readonly hidden?: readonly IAutoMovieStagingOutcomeUndecided[];

    /**
     * Which measure of the predicate decided it, counted from 0 in the order in
     * which the declaration lists them, inner ones where they stand. `null` when
     * no measure did.
     */
    readonly measure: number | null;

    /** The worst second, or `null` when untested or when no absolute witness can be represented. */
    readonly worst: number | null;
  }
}
