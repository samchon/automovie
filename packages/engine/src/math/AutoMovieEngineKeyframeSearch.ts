/** Find keys and adjoining segments on ordered sample clocks. */
export namespace AutoMovieEngineKeyframeSearch {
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
    // Godot's lower-bound Span::bisect (core/templates/span.h).
    return (t: number): number => {
      let low: number = 0;
      let high: number = length;
      while (low < high) {
        const middle: number = low + Math.floor((high - low) / 2);
        if (timeAt(middle) < t) low = middle + 1;
        else high = middle;
      }
      return low;
    };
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
    return (t: number): number => {
      let low: number = 0;
      let high: number = length;
      while (low < high) {
        const middle: number = low + Math.floor((high - low) / 2);
        if (timeAt(middle) <= t) low = middle + 1;
        else high = middle;
      }
      return low;
    };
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
    const admitted: T[] = intervals.filter(
      (entry: T): boolean => entry.start < entry.end,
    );
    const only: T | undefined = admitted[0];
    if (admitted.length < 2)
      return (t: number): T | undefined =>
        only !== undefined && only.start <= t && t < only.end
          ? only
          : undefined;
    if (
      admitted.every(
        (entry: T, index: number): boolean =>
          index === 0 || entry.start >= admitted[index - 1]!.end,
      )
    ) {
      const unended: (t: number) => number = prepareFirstAfter(
        admitted.length,
        (index: number): number => admitted[index]!.end,
      );
      return (t: number): T | undefined => {
        const entry: T | undefined = admitted[unended(t)];
        return entry !== undefined && entry.start <= t ? entry : undefined;
      };
    }
    const times: number[] = admitted
      .flatMap((entry: T): number[] => [entry.start, entry.end])
      .sort((a: number, b: number): number => a - b)
      .filter(
        (time: number, index: number, sorted: readonly number[]): boolean =>
          index === 0 || time !== sorted[index - 1],
      );
    const size: number = 2 ** Math.ceil(Math.log2(2 * times.length - 1));
    const owners: number[] = new Array<number>(2 * size).fill(admitted.length);
    const reached: (t: number) => number = prepareFirstAtOrAfter(
      times.length,
      (index: number): number => times[index]!,
    );
    admitted.forEach((entry: T, owner: number): void => {
      // Leaf 2k is the k-th distinct end and leaf 2k + 1 the gap after it.
      let left: number = size + 2 * reached(entry.start);
      let right: number = size + 2 * reached(entry.end) - 1;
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
    return (t: number): T | undefined => {
      if (t < times[0]! || t > times[times.length - 1]!) return undefined;
      const upper: number = reached(t);
      const slot: number = 2 * upper - (times[upper] === t ? 0 : 1);
      return admitted[owners[size + slot]!];
    };
  }

  /**
   * Prepare the search for the lower index of the segment around a time on an
   * ordered clock.
   *
   * Provide at least two strictly increasing finite keys and a finite time.
   * Out-of-range times select the nearest end segment. An exact interior key
   * uses the preceding or following segment according to exactKey.
   */
  export function prepareSegment(
    length: number,
    timeAt: (index: number) => number,
    exactKey: Tie,
  ): (t: number) => number {
    const final: number = length - 2;
    const next: boolean = exactKey === "next";
    return (t: number): number => {
      let low: number = 0;
      let high: number = final;
      while (low < high) {
        const middle: number = low + Math.ceil((high - low) / 2);
        const time: number = timeAt(middle);
        if (time < t || (time === t && next)) low = middle;
        else high = middle - 1;
      }
      return low;
    };
  }
}
