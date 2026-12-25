import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * List the seconds at which a movement is read over an interval, rising and each once: both ends,
 * the knots of its curves, the middle between two of these, and every step of the pictures.
 *
 * Exact film-frame multiples `step * FRAME_STEP` strictly inside `(from, to)` are always retained
 * even when `from / FRAME_STEP` rounds up to `step` in binary64 or when the span midpoint lies
 * within `SAME` of a film frame.
 */
export function seenSeconds(
  { start, end }: IAutoMovieMotionInterval,
  knots: Iterable<number>,
): readonly number[] {
  if (!(start < end)) return [start];
  const frameStep: number = AutoMovieGeometryMotionSampling.FRAME_STEP;
  const borders: readonly number[] = [
    ...new Set([
      start,
      ...[...knots].filter((knot) => knot > start && knot < end).sort(
        (a, b) => a - b,
      ),
      end,
    ]),
  ];
  const seconds: number[] = [start];
  for (const [index, to] of borders.slice(1).entries()) {
    const from: number = borders[index]!;
    const middle: number = from + (to - from) / 2;
    const inside: number[] = [];
    // Counted from the begin of the film and not of the interval, as the pictures are.
    let step: number = Math.floor(from / frameStep);
    while (step * frameStep <= from) ++step;
    for (; step * frameStep < to; ++step)
      inside.push(step * frameStep);
    if (
      middle > from &&
      middle < to &&
      !inside.some((frame) => Math.abs(frame - middle) <= SAME)
    )
      inside.push(middle);
    seconds.push(...inside.sort((a, b) => a - b), to);
  }
  return seconds;
}

/** Seconds by which a midpoint near a film frame collapses onto that exact film frame. */
const SAME: number = 1e-9;
