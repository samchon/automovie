import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

/**
 * Find a simple spelling of the playback scalar, never a nearby display rate.
 * Continued-fraction convergents only propose integer terms. A quotient must
 * reproduce every bit of fps. A scalar alone never certifies a native tick rate.
 */
export function identifyPlaybackRate(
  fps: number,
): IAutoMovieProductionFrameRate | null {
  if (!(fps > 0 && Number.isFinite(fps))) return null;
  // For two distinct fractions a/b and c/d with all terms below 2^26,
  // their relative gap |ad-bc|/(ad) exceeds 2^-52. They cannot share
  // a correctly rounded normal binary64 value. Larger ratios require
  // explicit terms. The convergents grow monotonically after the first.
  const limit: number = 1 << 26;
  let rest: number = fps;
  let a: number = 0;
  let b: number = 1;
  let c: number = 1;
  let d: number = 0;
  while (Number.isFinite(rest)) {
    const whole: number = Math.floor(rest);
    const numerator: number = whole * c + a;
    const denominator: number = whole * d + b;
    if (numerator >= limit || denominator >= limit) break;
    if (numerator / denominator === fps) return { numerator, denominator };
    if (whole === rest) break;
    rest = 1 / (rest - whole);
    a = c;
    b = d;
    c = numerator;
    d = denominator;
  }
  return null;
}
