import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Take a short step beside a second, within a smooth part, over which a rate is read from two values.
 *
 * Prefer the next step wherever it fits, then the longer side at a clipped boundary.
 * It ends on a multiple of the step, so that the readings of neighbouring steps are shared, and
 * is at least half a step long where the part is.
 */
export function stepBeside(
  { start, end }: IAutoMovieMotionInterval,
  second: number,
): IAutoMovieMotionInterval {
  const step: number = second / STEP;
  const next: number = Math.ceil(step + 0.5) * STEP;
  const behind: number = Math.min(end, next);
  const before: number = Math.max(start, Math.floor(step - 0.5) * STEP);
  // At a large absolute time even a whole grid step can round back onto the query.
  if (behind <= second && second < end)
    return { start: second, end: Math.min(end, second + Math.abs(second) * Number.EPSILON) };
  if (behind <= second && before >= second)
    return { start: Math.max(start, second - Math.abs(second) * Number.EPSILON), end: second };
  return (next <= end && behind > second) || behind - second >= second - before
    ? { start: second, end: behind }
    : { start: before, end: second };
}

/** Seconds of the step, a quarter of a picture. */
const STEP: number = AutoMovieGeometryMotionSampling.FRAME_STEP / 4;
