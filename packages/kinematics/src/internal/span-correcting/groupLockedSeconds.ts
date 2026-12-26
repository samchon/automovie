import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import type { ILocked } from "../joint-keeping/ILocked";

/**
 * Group the rising seconds by the latest lock that holds an open coordinate.
 *
 * A lock takes its value at its opening and still holds at its release. Later
 * openings cover earlier ones. Once they expire the last surviving opening
 * leads again, so each interval enters and leaves the stack at most once.
 *
 * @returns Free seconds first, then groups in order of opening. Each group
 *   keeps its seconds in time order even when it resumes after another group.
 */
export function groupLockedSeconds(
  { seconds, unknowns }: Pick<IAutoMovieResolvedSpan, "seconds" | "unknowns">,
  locks: readonly ILocked[],
): readonly (readonly number[])[] {
  if (seconds.length === 0) return [];
  if (locks.length === 0) return [[...seconds]];

  const open = new Map<number, Set<number>>();
  for (const { body, coordinates } of unknowns) {
    const own = open.get(body);
    if (own === undefined) open.set(body, new Set(coordinates));
    else for (const coordinate of coordinates) own.add(coordinate);
  }
  const intervals: IAutoMovieMotionInterval[] = [];
  for (const { body, coordinate, interval } of locks)
    if (open.get(body)?.has(coordinate))
      intervals.push({ start: interval.start, end: interval.end });
  if (intervals.length === 0) return [[...seconds]];
  intervals.sort((a, b) => a.start - b.start);

  const groups = new Map<number, number[]>();
  const active: IAutoMovieMotionInterval[] = [];
  let next: number = 0;
  for (const second of seconds) {
    while (next < intervals.length && intervals[next]!.start < second)
      active.push(intervals[next++]!);
    while (active.length > 0 && active.at(-1)!.end < second)
      active.pop();
    const start: number = active.at(-1)?.start ?? -Infinity;
    const group = groups.get(start);
    if (group === undefined) groups.set(start, [second]);
    else group.push(second);
  }
  return [...groups].sort(([a], [b]) => a - b).map(([, group]) => group);
}
