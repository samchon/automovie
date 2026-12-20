import {
  prepareFirstAfter as prepareFirstAfterKeyframes,
  prepareFirstAtOrAfter as prepareFirstAtOrAfterKeyframes,
  prepareFirstContaining as prepareFirstContainingKeyframes,
  prepareSegment as prepareSegmentKeyframes,
  prepareSegmentSweep as prepareSegmentSweepKeyframes,
} from "../../internal/keyframes/keyframeSearch";

/** Find keys and adjoining segments on ordered sample clocks. */
export namespace AutoMovieGeometryKeyframeSearch {
  /** Choose which segment owns an exact interior key. */
  export type Tie = "previous" | "next";

  /**
   * Prepare the search for the first key at or after a time.
   *
   * Keys must be nondecreasing. Equal times select the first matching key, so
   * this can find the earliest ending span at a shared boundary. To sample the
   * span itself, also compare the time to the selected span's start.
   *
   * @param length The number of keys, which may be zero.
   * @param timeAt The time of a key, in seconds, by its zero-based index.
   * @returns A reader of the first qualifying index at `t` seconds, or `length`
   *   when none qualifies.
   */
  export function prepareFirstAtOrAfter(
    length: number,
    timeAt: (index: number) => number,
  ): (t: number) => number {
    return prepareFirstAtOrAfterKeyframes(length, timeAt);
  }

  /**
   * Prepare the search for the first key strictly after a time, as C++'s
   * `std::upper_bound` does.
   *
   * Keys must be nondecreasing. Every key equal to the time is passed over, so
   * this finds the first span that starts after a shared boundary.
   *
   * @param length The number of keys, which may be zero.
   * @param timeAt The time of a key, in seconds, by its zero-based index.
   * @returns A reader of the first qualifying index at `t` seconds, or `length`
   *   when none qualifies.
   */
  export function prepareFirstAfter(
    length: number,
    timeAt: (index: number) => number,
  ): (t: number) => number {
    return prepareFirstAfterKeyframes(length, timeAt);
  }

  /** An interval of a clock, its start in and its end out, in seconds. */
  export interface IInterval {
    /** The first second it holds. */
    readonly start: number;

    /** The second it ends at, which it does not hold. */
    readonly end: number;
  }

  /**
   * Prepare a reader of which interval holds a time, the earliest-listed one
   * winning where intervals overlap: a list of phases or overrides in priority
   * order, read once per frame.
   *
   * Intervals may overlap, nest or share an end; an interval whose `end` is not
   * after its `start` holds nothing. Prepared once in `O(n log n)`; each read
   * is `O(log n)`. Sorted, disjoint intervals that at most touch are read by
   * one search of their ends; any others are stored on a segment tree over
   * their ends (de Berg, Cheong, van Kreveld and Overmars 2008,
   * "Computational Geometry", 3rd ed., section 10.3), with each end and each
   * gap between two ends as its own leaf.
   *
   * The read is the stabbing query of the `intervaltree` package's
   * `IntervalTree.at` (chaimleib/intervaltree, Apache-2.0), answered with the
   * earliest-listed interval instead of the set.
   *
   * @param intervals The intervals, highest priority first.
   * @returns A reader of the earliest-listed interval holding a time, its start
   *   in and its end out, or `undefined` where none does.
   */
  export function prepareFirstContaining<T extends IInterval>(
    intervals: readonly T[],
  ): (t: number) => T | undefined {
    return prepareFirstContainingKeyframes<T>(intervals);
  }

  /**
   * Prepare the search for the lower index of the segment around a time on an
   * ordered clock.
   *
   * Provide at least two strictly increasing finite keys and a finite time.
   * Out-of-range times select the nearest end segment. An exact interior key
   * uses the preceding or following segment according to exactKey.
   *
   * A caller reading nearby times may pass its previous answer as `hint`;
   * the answer never depends on it, and a read stays logarithmic.
   */
  export function prepareSegment(
    length: number,
    timeAt: (index: number) => number,
    exactKey: Tie,
  ): (t: number, hint?: number) => number {
    return prepareSegmentKeyframes(length, timeAt, exactKey);
  }

  /**
   * Read segment indices on a fixed clock in any order.
   *
   * The keys and tie rule follow {@link prepareSegment}. Keep the keys fixed
   * for the reader's lifetime. Each reader retains one interval and skips
   * key reads while the time stays inside it. A seek costs O(log n) at most.
   */
  export function prepareSegmentSweep(
    length: number,
    timeAt: (index: number) => number,
    exactKey: Tie,
  ): (t: number) => number {
    return prepareSegmentSweepKeyframes(length, timeAt, exactKey);
  }
}
