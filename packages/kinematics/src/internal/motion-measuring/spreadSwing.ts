import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICurveSpread } from "./ICurveSpread";
import type { ISpinSpread } from "./ISpinSpread";
import { spreadTimes } from "./spreadTimes";

/**
 * Bound the turn that `spinVector` gives over a span, from the bound of its rotation vector.
 *
 * Its Jacobian is the mean of the turns by `k s` for `k` from 0 to 1. So it lengthens nothing, it changes by at
 * most half of what `s` changes, and its derivative along `u` by at most a third of that times the length of `u`.
 * Two rotation vectors differ by at least the angle between their turns.
 *
 * @param u Rate of the rotation vector in the middle of the span.
 * @param uRate Rate of that.
 * @param change How far the rotation vector can be from there.
 */
export function spreadSwing(
  u: IAutoMovieVector3,
  uRate: IAutoMovieVector3,
  { value, rate, bend }: ICurveSpread,
): ISpinSpread {
  const speed: number = AutoMovieGeometryVector3.length(u);
  const gain: number = AutoMovieGeometryVector3.length(uRate);
  return {
    angle: value,
    turning: rate + spreadTimes(value, speed / 2),
    turningRate: bend + spreadTimes(value, gain / 2 + speed * speed / 3) +
      spreadTimes(rate, speed + rate / 2),
  };
}
