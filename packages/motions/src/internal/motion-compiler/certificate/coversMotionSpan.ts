import type { IMotionSpan } from "./IMotionSpan";

/** Whether one of some disjoint spans holds another whole. */
export function coversMotionSpan(
  spans: readonly IMotionSpan[],
  span: IMotionSpan,
): boolean {
  return spans.some(
    ({ start, end }: IMotionSpan): boolean =>
      start <= span.start && span.end <= end,
  );
}
