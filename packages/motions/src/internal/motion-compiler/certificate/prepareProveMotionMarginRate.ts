import type { IMotionMarginRate } from "./IMotionMarginRate";
import type { IMotionSpan } from "./IMotionSpan";
import type { MotionMarginProver } from "./MotionMarginProver";
import { measureMotionFreeSpan } from "./measureMotionFreeSpan";

/**
 * What one read proves of a margin bounded by its speed, the free span of
 * `measureMotionFreeSpan`. The greatest speed over `path` is bounded once.
 *
 * @param path The whole span to certify.
 */
export function prepareProveMotionMarginRate<State>(
  margin: IMotionMarginRate<State>,
  path: IMotionSpan,
): MotionMarginProver<State> {
  const peak: number = margin.rate(path.start, path.end);
  return (
    _state: State,
    gap: IMotionSpan,
    time: number,
    value: number,
  ): IMotionSpan | undefined => {
    const { start, end }: IMotionSpan = gap;
    if (!(value >= 0)) return undefined;
    if (start === end) return gap;
    const rate: number = margin.rate(start, end);
    if (!Number.isFinite(rate)) return undefined;
    const own: IMotionSpan = measureMotionFreeSpan(
      path,
      peak,
      margin.rate,
      time,
      value,
    );
    if (own.start <= start && end <= own.end) return own;
    // The gap's own rate can be far below the greatest one. It is zero where a
    // contact is held.
    if (rate * Math.max(time - start, end - time) <= value) return gap;
    const middle: number = start + (end - start) / 2;
    return rate * (end - start) > margin.resolution &&
      start < middle &&
      middle < end
      ? own
      : undefined;
  };
}
