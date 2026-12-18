import type { IMotionSpan } from "./IMotionSpan";

/**
 * Unite a span with ordered, disjoint ones. Spans that share an endpoint
 * become one.
 *
 * hpp-core's `Intervals::unionInterval`,
 * `src/continuous-validation/intervals.hh` at commit
 * bc815168ed1b95608acf4d42c659827a5fc79ba0 (BSD-2-Clause, Copyright (c) 2014
 * CNRS, Florent Lamiraux).
 */
export function uniteMotionSpan(
  spans: readonly IMotionSpan[],
  added: IMotionSpan,
): IMotionSpan[] {
  const before: IMotionSpan[] = [];
  const after: IMotionSpan[] = [];
  let { start, end }: IMotionSpan = added;
  for (const span of spans)
    if (span.end < start) before.push(span);
    else if (span.start > end) after.push(span);
    else {
      start = Math.min(start, span.start);
      end = Math.max(end, span.end);
    }
  return [...before, { start, end }, ...after];
}
