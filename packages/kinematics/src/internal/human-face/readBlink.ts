import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";

import type { IBlink } from "./IBlink";

const { share } = Sampling.prepareMinimumJerk();

/**
 * How far a blink has closed the lids at a film second, from 0 to 1.
 *
 * The lids fall on a minimum-jerk step. They leave the closure on the same step
 * run ahead of time, so they rise quickly and settle slowly, as the lid's
 * reopening is measured to.
 */
export function readBlink(blink: IBlink, second: number): number {
  const { start, closed, opening, end } = blink;
  if (second <= start || second >= end) return 0;
  if (second < closed) return share((second - start) / (closed - start));
  if (second <= opening) return 1;
  const left: number = (end - second) / (end - opening);
  return 1 - share(1 - left * left);
}
