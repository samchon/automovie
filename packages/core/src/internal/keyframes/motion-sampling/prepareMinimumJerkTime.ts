import type {
  AutoMovieCoreMotionSampling,
} from "../../../motion/interpolation/AutoMovieCoreMotionSampling";
import { powBinary64 } from "../../binary64/binary64Operations";
import { prepareMinimumJerk } from "./prepareMinimumJerk";

const SHARE_RESOLUTION: number = powBinary64(2, -48);

/**
 * Prepare the normalized time at which the profile has covered a share of its
 * travel, the inverse of `share`: 0 for a share of none or less, 1 for the
 * whole travel or more, and otherwise the time `share` reaches it at, by
 * bisection to 2^-48 of the unit, since the quintic is strictly increasing on
 * [0, 1] and has no closed-form inverse.
 */
export function prepareMinimumJerkTime(): (travel: number) => number {
  const { share, rate }: AutoMovieCoreMotionSampling.IMinimumJerk = prepareMinimumJerk();
  return (travel: number): number => {
    if (travel <= 0) return 0;
    if (travel >= 1) return 1;
    let low: number = 0;
    let high: number = 1;
    let u: number = travel;
    for (let i: number = 0; i < 64; ++i) {
      const miss: number = share(u) - travel;
      if (miss === 0) return u;
      if (miss < 0) low = u;
      else high = u;
      const slope: number = rate(u);
      let next: number = (low + high) / 2;
      if (slope > 0) {
        const newton: number = u - miss / slope;
        if (newton > low && newton < high) next = newton;
      }
      if (
        Math.abs(next - u) <= SHARE_RESOLUTION ||
        high - low <= SHARE_RESOLUTION
      )
        return next;
      u = next;
    }
    return u;
  };
}
