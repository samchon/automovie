import {
  type IMotionKeyFraction as F, MOTION_KEY_ONE as one,
  addMotionKeyFractions as add, divideMotionKeyFractions as divide,
  multiplyMotionKeyFractions as mul, roundMotionKeyFraction as round,
  scaleMotionKeyFraction as scale, subtractMotionKeyFractions as sub,
  toMotionKeyFraction as fraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ISweepRoot } from "./ISweepRoot";

// Positive travel in the chosen direction. Convert only surviving
// boundaries. The same algebraic root on the same clock is a true tie.
export function turnPhase(
  root: ISweepRoot, quarter: number, from: number, to: number,
): ISweepRoot {
  const start: F = fraction(from);
  const travel: F = sub(fraction(to), start);
  const offset: F = sub(fraction(90 * quarter), start);
  if (root.low === root.high && (root.low === 0 || root.low === 1)) {
    const exact: F = divide(add(offset, fraction(90 * root.low)), travel);
    return { low: round(exact, -1), high: round(exact, 1), exact };
  }
  const low: number = bound(root.low, -1);
  const high: number = bound(root.high, 1);
  const key: string = root.exact ? `${root.exact.numerator}/${root.exact.denominator}`
    : root.low === root.high ? String(root.low) : `${root.equation}@${root.low}`;
  return { low, high, equation: `${from}:${to}:${quarter}:${key}` };

  function bound(t: number, side: -1 | 1): number {
    // atan(t) = pi/4 - atan((1-t)/(1+t)) keeps the series argument
    // at most 1/2. For x(t)=t, CppAD 8141417b atan_op.hpp:38-57 gives
    // the alternating odd powers by (1+t^2) atan'(t) = 1. Bound the
    // remainder between successive sums, using exact fractions here.
    // See test_more/general/atan.cpp:27-49 for the inverse identity.
    const u: F = fraction(t);
    const reduced: boolean = t > 0.5;
    const x: F = reduced ? divide(sub(one, u), add(one, u)) : u;
    const direction: number = reduced ? -side : side;
    const square: F = mul(x, x);
    let power: F = x;
    let sum: F = x;
    for (let k: bigint = 3n; ; k += 2n) {
      power = scale(mul(power, square), -1n);
      const next: F = add(sum, scale(power, 1n, k));
      if (round(next) === round(sum)) {
        const angle: F = (power.numerator > 0n) === (direction > 0) ? next : sum;
        // FCL ae86ecde include/fcl/math/constants.h:134, truncated
        // down and up at the twentieth fractional decimal place.
        const pi: bigint = 314159265358979323846n + (direction > 0 ? 0n : 1n);
        const degrees: F = scale(angle, 360n * 10n ** 20n, pi);
        return round(divide(add(offset, reduced ? sub(fraction(90), degrees) : degrees), travel), side);
      }
      sum = next;
    }
  }
}
