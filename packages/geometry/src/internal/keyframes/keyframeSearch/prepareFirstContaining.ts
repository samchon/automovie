import type { AutoMovieGeometryKeyframeSearch } from "../../../math/optimization/AutoMovieGeometryKeyframeSearch";
import { prepareFirstAfter } from "./prepareFirstAfter";
import { prepareFirstAtOrAfter } from "./prepareFirstAtOrAfter";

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
 * @reference [intervaltree](https://github.com/chaimleib/intervaltree): the stabbing
 * query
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
  // The least power of two that holds every leaf.
  let size: number = 1;
  while (size < 2 * times.length - 1) size *= 2;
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
    if (times[0]! <= t && t <= times[times.length - 1]!) {
      const upper: number = reached(t);
      const slot: number = 2 * upper - (times[upper] === t ? 0 : 1);
      return admitted[owners[size + slot]!];
    }
    return undefined;
  };
}

type IInterval = AutoMovieGeometryKeyframeSearch.IInterval;
