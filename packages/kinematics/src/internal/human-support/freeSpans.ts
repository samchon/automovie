import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * List the times in which a body may tip off its supports.
 *
 * It may tip on the way to and from every posture that is free.
 *
 * @param keys The postures, ordered by time.
 * @param others Further times in which it is not held to its balance.
 * @returns Intervals in order that neither meet nor overlap.
 */
export function freeSpans(
  keys: readonly { readonly second: number; readonly free: boolean }[], others: readonly IAutoMovieMotionInterval[] = [],
): IAutoMovieMotionInterval[] {
  const spans: IAutoMovieMotionInterval[] = [...others];
  for (let k: number = 1; k < keys.length; ++k)
    if (keys[k - 1]!.free || keys[k]!.free) spans.push({ start: keys[k - 1]!.second, end: keys[k]!.second });
  const merged: { start: number; end: number }[] = [];
  for (const { start, end } of spans.sort((a: IAutoMovieMotionInterval, b: IAutoMovieMotionInterval): number => a.start - b.start)) {
    const last: { start: number; end: number } | undefined = merged.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else merged.push({ start, end });
  }
  return merged;
}
