/** Find keys and adjoining segments on ordered sample clocks. */
export namespace AutoMovieEngineKeyframeSearch {
  /** Choose which segment owns an exact interior key. */
  export type Tie = "previous" | "next";

  /**
   * Find the first key at or after a sample time.
   *
   * Keys must be nondecreasing. Equal times select the first matching key, so
   * this can find the earliest ending span at a shared boundary. To sample the
   * span itself, also compare the sample time to the selected span's start.
   *
   * @param length The number of keys, which may be zero.
   * @param timeAt The time of a key, in seconds, by its zero-based index.
   * @param time The sample time, in seconds.
   * @returns The first qualifying index, or `length` when none qualifies.
   */
  export function firstAtOrAfter(
    length: number,
    timeAt: (index: number) => number,
    time: number,
  ): number {
    // Godot's lower-bound Span::bisect (core/templates/span.h).
    let low: number = 0;
    let high: number = length;
    while (low < high) {
      const middle: number = low + Math.floor((high - low) / 2);
      if (timeAt(middle) < time) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  /**
   * Find the first key strictly after a sample time, as C++'s
   * `std::upper_bound` does.
   *
   * Keys must be nondecreasing. Every key equal to the time is passed over, so
   * this finds the first span that starts after a shared boundary.
   *
   * @param length The number of keys, which may be zero.
   * @param timeAt The time of a key, in seconds, by its zero-based index.
   * @param time The sample time, in seconds.
   * @returns The first qualifying index, or `length` when none qualifies.
   */
  export function firstAfter(
    length: number,
    timeAt: (index: number) => number,
    time: number,
  ): number {
    let low: number = 0;
    let high: number = length;
    while (low < high) {
      const middle: number = low + Math.floor((high - low) / 2);
      if (timeAt(middle) <= time) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  /** A closed interval of a clock, both ends included, in seconds. */
  export interface IInterval {
    /** The first included second. */
    readonly from: number;

    /** The last included second. */
    readonly to: number;
  }

  /**
   * Prepare a reader of which interval holds a time, the earliest-listed one
   * winning where intervals overlap: a list of phases or overrides in priority
   * order, read once per frame.
   *
   * Intervals may overlap, nest or share an end; an interval whose `to` is
   * before its `from` holds nothing. Prepared once in `O(n log n)`; each read
   * is `O(log n)`. Sorted, disjoint intervals that at most touch are read by
   * one search of their ends; any others are stored on a segment tree over
   * their ends (de Berg, Cheong, van Kreveld and Overmars 2008,
   * "Computational Geometry", 3rd ed., section 10.3), with each end and each
   * gap between two ends as its own leaf, so a shared end can have a different
   * owner from the gaps on either side.
   *
   * The read is the stabbing query of the `intervaltree` package's
   * `IntervalTree.at` (chaimleib/intervaltree, Apache-2.0) with both ends
   * closed, answered with the earliest-listed interval instead of the set.
   *
   * @param intervals The intervals, highest priority first.
   * @returns A reader of the earliest-listed interval holding a time, both
   *   ends included, or `undefined` where none does.
   */
  export function firstContaining<T extends IInterval>(
    intervals: readonly T[],
  ): (time: number) => T | undefined {
    const admitted: T[] = intervals.filter(
      (entry: T): boolean => entry.from <= entry.to,
    );
    const only: T | undefined = admitted[0];
    if (admitted.length < 2)
      return (time: number): T | undefined =>
        only !== undefined && time >= only.from && time <= only.to
          ? only
          : undefined;
    if (
      admitted.every(
        (entry: T, index: number): boolean =>
          index === 0 || entry.from >= admitted[index - 1]!.to,
      )
    ) {
      function endAt(index: number): number {
        return admitted[index]!.to;
      }
      return (time: number): T | undefined => {
        const entry: T | undefined =
          admitted[firstAtOrAfter(admitted.length, endAt, time)];
        return entry !== undefined && time >= entry.from ? entry : undefined;
      };
    }
    const times: number[] = admitted
      .flatMap((entry: T): number[] => [entry.from, entry.to])
      .sort((a: number, b: number): number => a - b)
      .filter(
        (time: number, at: number, sorted: readonly number[]): boolean =>
          at === 0 || time !== sorted[at - 1],
      );
    const size: number = 2 ** Math.ceil(Math.log2(2 * times.length - 1));
    const owners: number[] = new Array<number>(2 * size).fill(admitted.length);
    function timeOf(index: number): number {
      return times[index]!;
    }
    admitted.forEach((entry: T, owner: number): void => {
      // Leaf 2k is the k-th distinct end and leaf 2k + 1 the gap after it.
      let left: number =
        size + 2 * firstAtOrAfter(times.length, timeOf, entry.from);
      let right: number =
        size + 2 * firstAtOrAfter(times.length, timeOf, entry.to);
      while (left <= right) {
        if (left % 2 === 1) {
          owners[left] = Math.min(owner, owners[left]!);
          ++left;
        }
        if (right % 2 === 0) {
          owners[right] = Math.min(owner, owners[right]!);
          --right;
        }
        left = Math.floor(left / 2);
        right = Math.floor(right / 2);
      }
    });
    // Push each node's owner down, so a leaf holds the least on its path.
    for (let node: number = 2; node < owners.length; ++node)
      owners[node] = Math.min(owners[node]!, owners[Math.floor(node / 2)]!);
    return (time: number): T | undefined => {
      if (time < times[0]! || time > times[times.length - 1]!) return undefined;
      const upper: number = firstAtOrAfter(times.length, timeOf, time);
      const slot: number = 2 * upper - (times[upper] === time ? 0 : 1);
      return admitted[owners[size + slot]!];
    };
  }

  /**
   * Find the lower index of the segment around a time on an ordered clock.
   *
   * Provide at least two strictly increasing finite keys and a finite sample
   * time. Out-of-range times select the nearest end segment. An exact interior
   * key uses the preceding or following segment according to exactKey.
   */
  export function segment(
    length: number,
    timeAt: (index: number) => number,
    time: number,
    exactKey: Tie,
  ): number {
    let low: number = 0;
    let high: number = length - 2;
    while (low < high) {
      const middle: number = low + Math.ceil((high - low) / 2);
      const key: number = timeAt(middle);
      if (key < time || (key === time && exactKey === "next")) low = middle;
      else high = middle - 1;
    }
    return low;
  }
}
