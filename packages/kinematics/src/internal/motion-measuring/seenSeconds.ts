import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { FRAME_STEP } from "./FRAME_STEP";

/**
 * List the seconds at which a movement is read over an interval: both ends, the knots of its
 * curves and every step of the pictures, rising and each once.
 */
export function seenSeconds(
  { start, end }: IAutoMovieMotionInterval,
  knots: Iterable<number>,
): readonly number[] {
  const seconds: Set<number> = new Set([start, end]);
  for (const knot of knots) if (knot > start && knot < end) seconds.add(knot);
  // Counted from the begin of the film and not of the interval, as the pictures are.
  for (
    let step: number = Math.floor(start / FRAME_STEP) + 1;
    step * FRAME_STEP < end;
    ++step
  )
    seconds.add(step * FRAME_STEP);
  return [...seconds].sort((a, b) => a - b);
}
