import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { FRAME_STEP } from "../motion-measuring/FRAME_STEP";

/**
 * Take about one step of the pictures beside a second, within a smooth part.
 *
 * It is the step behind the second, or the one before it where the part has more room there.
 * It ends on a step of the pictures, so that the readings of neighbouring steps are shared, and
 * is at least half a step long where the part is.
 */
export function stepBeside(
  { start, end }: IAutoMovieMotionInterval,
  second: number,
): IAutoMovieMotionInterval {
  const step: number = second / FRAME_STEP;
  const behind: number = Math.min(end, Math.ceil(step + 0.5) * FRAME_STEP);
  const before: number = Math.max(start, Math.floor(step - 0.5) * FRAME_STEP);
  return behind - second >= second - before
    ? { start: second, end: behind }
    : { start: before, end: second };
}
