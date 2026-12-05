import { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { SAME_INSTANT } from "./SAME_INSTANT";

/**
 * Key times of one moving span: its start, every delivery frame strictly inside
 * it, and its end, in shot-local seconds.
 *
 * Frame `k` sits at `k × denominator / numerator`, the expression the render
 * frame sampler uses, so a delivered frame reads a key rather than a chord
 * between two. A frame within 1e-9 s of either end is left to that end. A zero
 * span gives its start alone. Throws when the first or last frame index is not
 * a safe integer, because the enumeration could then not progress.
 */
export function frameKeyTimes(
  t0: number,
  t1: number,
  rate: IAutoMovieProductionFrameRate,
): number[] {
  const times: number[] = [t0];
  if (t1 <= t0) return times;
  const first: number = Math.floor((t0 * rate.numerator) / rate.denominator);
  const last: number = Math.ceil((t1 * rate.numerator) / rate.denominator);
  for (let k: number = first; k <= last; ++k) {
    const t: number = (k * rate.denominator) / rate.numerator;
    if (t > t0 + SAME_INSTANT && t < t1 - SAME_INSTANT) times.push(t);
  }
  times.push(t1);
  return times;
}
