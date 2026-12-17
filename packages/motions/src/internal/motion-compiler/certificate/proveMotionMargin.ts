import type { IMotionMarginProof } from "./IMotionMarginProof";
import type { IMotionSpan } from "./IMotionSpan";
import { measureMotionFreeSpan } from "./measureMotionFreeSpan";

/**
 * The span that one read of a margin proves, or undefined where dividing the
 * gap further would decide nothing.
 *
 * @param path The whole span to certify.
 * @param gap The unproven span that holds `time`.
 * @param value The margin read at `time`, not negative.
 */
export function proveMotionMargin<State>(
  { margin, peak }: IMotionMarginProof<State>,
  path: IMotionSpan,
  gap: IMotionSpan,
  time: number,
  value: number,
): IMotionSpan | undefined {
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
}
