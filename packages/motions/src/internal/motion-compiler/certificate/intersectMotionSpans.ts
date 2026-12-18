import type { IMotionSpan } from "./IMotionSpan";

/** The seconds that two ordered lists of disjoint spans share, in order. */
export function intersectMotionSpans(
  first: readonly IMotionSpan[],
  second: readonly IMotionSpan[],
): IMotionSpan[] {
  const shared: IMotionSpan[] = [];
  let i: number = 0;
  let j: number = 0;
  while (i < first.length && j < second.length) {
    const start: number = Math.max(first[i]!.start, second[j]!.start);
    const end: number = Math.min(first[i]!.end, second[j]!.end);
    if (start <= end) shared.push({ start, end });
    if (first[i]!.end < second[j]!.end) ++i;
    else ++j;
  }
  return shared;
}
