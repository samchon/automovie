import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Merge motion cuts and their midpoints with the required picture observations.
 *
 * No observation proves the interval around it. Keep distinct binary64 times even when
 * division rounds a time just before a picture up to the picture number.
 */
export function seenSeconds(
  { start, end }: IAutoMovieMotionInterval,
  knots: Iterable<number>,
): readonly number[] {
  if (start >= end) return [start];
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
    let pending: boolean = middle > from && middle < to;
    for (
      let step: number = Math.floor(from / frameStep);
      step * frameStep < to && step + 1 > step;
      ++step
    ) {
      const frame: number = step * frameStep;
      if (frame <= seconds.at(-1)!) continue;
      if (pending && middle <= frame) {
        if (middle < frame) seconds.push(middle);
        pending = false;
      }
      seconds.push(frame);
    }
    if (pending) seconds.push(middle);
    seconds.push(to);
  }
  return seconds;
}
