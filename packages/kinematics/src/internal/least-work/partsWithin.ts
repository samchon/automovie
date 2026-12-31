import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { isOneSecond } from "../curve-writing/isOneSecond";
import type { IMovementPart } from "./IMovementPart";

/**
 * Cut the smooth parts of a balance to the time being checked.
 *
 * A single instant asks for one reading. Over a span, skip even a positive
 * overlap if it amounts to one instant. Rates over such a span can turn
 * rounding of the places into an arbitrarily large force.
 *
 * @param parts Disjoint parts in time order from the reserve reader.
 */
export function partsWithin(
  parts: readonly IMovementPart[],
  { start, end }: IAutoMovieMotionInterval,
): readonly IMovementPart[] {
  if (start === end) return [{ start, end, still: true }];
  let first: number = 0;
  let past: number = parts.length;
  if (parts.length && parts[0]!.end <= start) {
    first = 1;
    while (first < past) {
      const middle: number = first + Math.floor((past - first) / 2);
      if (parts[middle]!.end <= start) first = middle + 1;
      else past = middle;
    }
  }
  const found: IMovementPart[] = [];
  for (let i: number = first; i < parts.length; ++i) {
    const one: IMovementPart = parts[i]!;
    if (one.start >= end) break;
    const from: number = Math.max(one.start, start);
    const to: number = Math.min(one.end, end);
    if (from < to && !isOneSecond(from, to))
      found.push({ start: from, end: to, still: one.still, ...(one.fitted && { fitted: one.fitted }) });
  }
  return found;
}
