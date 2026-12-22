import { AutoMovieGeometrySortedSearchOperations as Sorted } from "@automovie/geometry";

/**
 * Find the node of a change at or before a time. Of two nodes at one time, the
 * left limit takes the first and every other read the second.
 *
 * @param times The times of the nodes, at least one.
 * @returns Its index, and whether the time lies between it and the next one. A
 *   time before the first node finds the first one.
 */
export function locateBodyNode(times: ArrayLike<number>, time: number, left: boolean): { readonly at: number; readonly inside: boolean } {
  const found: number = Sorted.locateSpan(times, time, times.length);
  const at: number = left && found > 0 && times[found - 1] === time ? found - 1 : found;
  return { at, inside: times[at]! < time && at + 1 < times.length };
}
