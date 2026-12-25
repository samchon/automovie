import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * List the seconds at which a movement is read over an interval, rising and each once: both ends,
 * the knots of its curves, the middle between two of these, and every step of the pictures.
 */
export function seenSeconds(
  { start, end }: IAutoMovieMotionInterval,
  knots: Iterable<number>,
): readonly number[] {
  if (!(start < end)) return [start];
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
    const inside: number[] = middle > from && middle < to ? [middle] : [];
    // Counted from the begin of the film and not of the interval, as the pictures are.
    for (
      let step: number = Math.floor(from / AutoMovieGeometryMotionSampling.FRAME_STEP) + 1;
      step * AutoMovieGeometryMotionSampling.FRAME_STEP < to;
      ++step
    )
      if (Math.abs(step * AutoMovieGeometryMotionSampling.FRAME_STEP - middle) > SAME)
        inside.push(step * AutoMovieGeometryMotionSampling.FRAME_STEP);
    seconds.push(...inside.sort((a, b) => a - b), to);
  }
  return seconds;
}

/** Seconds by which two readings differ only through rounding. */
const SAME: number = 1e-9;
