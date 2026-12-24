import type { IAutoMovieMotionInterval, IAutoMovieResolvedPart } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";

type IUnknown = IAutoMovieResolvedPart.IUnknown;

/**
 * List the parts of a time that are looked at: all of it, or where something moved
 * otherwise that is read.
 *
 * @param looked Seconds that are looked at as a whole.
 * @param asked Seconds in which something is asked.
 * @param reads Everything whose movement can change the answer.
 * @param anchors Times whose state every answer reads. A change in one asks for all of the time.
 */
export function changedWindows(
  looked: IAutoMovieMotionInterval,
  asked: IAutoMovieMotionInterval,
  reads: readonly IUnknown[],
  changed: AutoMovieKinematicsBaseChecking.IProps["changed"],
  anchors: readonly IAutoMovieMotionInterval[],
): readonly IAutoMovieMotionInterval[] {
  const start: number = Math.max(looked.start, asked.start);
  const end: number = Math.min(looked.end, asked.end);
  if (start > end) return [];
  if (changed === null) return [{ start, end }];
  const read: AutoMovieKinematicsBaseChecking.IChange[] = changed.filter(({ unknown }): boolean => reads.some((one: IUnknown): boolean => shares(one, unknown)));
  const touches = (one: IAutoMovieMotionInterval, other: IAutoMovieMotionInterval): boolean => one.start <= other.end && one.end >= other.start;
  if (read.some(({ interval }): boolean => anchors.some((anchor: IAutoMovieMotionInterval): boolean => touches(interval, anchor)))) return [{ start, end }];
  const parts: IAutoMovieMotionInterval[] = read
    .filter(({ interval }): boolean => touches(interval, { start, end }))
    .map(({ interval }): IAutoMovieMotionInterval => ({ start: Math.max(start, interval.start), end: Math.min(end, interval.end) }))
    .sort((a: IAutoMovieMotionInterval, b: IAutoMovieMotionInterval): number => a.start - b.start);
  const joined: IAutoMovieMotionInterval[] = [];
  for (const part of parts) {
    const before: IAutoMovieMotionInterval | undefined = joined.at(-1);
    if (before === undefined || before.end < part.start) joined.push(part);
    else joined[joined.length - 1] = { start: before.start, end: Math.max(before.end, part.end) };
  }
  // A change that ends where something begins does not reach into it.
  return start === end ? joined.slice(0, 1) : joined.filter((part: IAutoMovieMotionInterval): boolean => part.start < part.end);
}

function shares(one: IUnknown, other: IUnknown): boolean {
  return one.body === other.body && ((one.root && other.root) || one.coordinates.some((coordinate: number): boolean => other.coordinates.includes(coordinate)));
}
