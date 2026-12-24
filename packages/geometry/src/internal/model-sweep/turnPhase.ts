import {
  addMotionKeyFractions as add,
  divideMotionKeyFractions as divide,
  toMotionKeyFraction as fraction,
  makeMotionKeyFraction,
  MOTION_KEY_ONE as one,
  roundMotionKeyFraction as round,
  subtractMotionKeyFractions as sub,
  type IMotionKeyFraction as F,
} from "../exact-polynomials/motionKeyFraction";
import type { ISweepRoot } from "./ISweepRoot";
import { SWEEP_PI } from "./SWEEP_PI";
import { SWEEP_SCALE } from "./SWEEP_SCALE";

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
  const left: F = bound(
    root.exact ?? root.refined?.[0] ?? fraction(root.low),
    -1,
  );
  const right: F = bound(
    root.exact ?? root.refined?.[1] ?? fraction(root.high),
    1,
  );
  const key: string = root.exact
    ? `${root.exact.numerator}/${root.exact.denominator}`
    : root.low === root.high
      ? String(root.low)
      : `${root.equation}@${root.low}`;
  return {
    low: round(left, -1),
    high: round(right, 1),
    refined: [left, right],
    equation: `${from}:${to}:${quarter}:${key}`,
  };

  function bound(u: F, side: -1 | 1): F {
    // atan(t) = pi/4 - atan((1-t)/(1+t)) keeps the series argument
    // at most 1/2. For x(t)=t, CppAD 8141417b atan_op.hpp:38-57 gives
    // the alternating odd powers by (1+t^2) atan'(t) = 1. Bound the
    // remainder between successive sums. Round every signed term
    // outward and stop when the entire tail fits in one grid unit.
    // See test_more/general/atan.cpp:27-49 for the inverse identity.
    const reduced: boolean = 2n * u.numerator > u.denominator;
    const x: F = reduced ? divide(sub(one, u), add(one, u)) : u;
    const direction: number = reduced ? -side : side;
    const nn: bigint = x.numerator * x.numerator;
    const dd: bigint = x.denominator * x.denominator;
    // Enclose each positive power on the same grid so the integers
    // do not grow with the number of terms.
    let lower: bigint = x.numerator * SWEEP_SCALE / x.denominator;
    let upper: bigint = (x.numerator * SWEEP_SCALE + x.denominator -
      1n) /
      x.denominator;
    let angle: bigint = 0n;
    let positive: boolean = true;
    for (let k: bigint = 1n;; k += 2n) {
      const up: boolean = positive === (direction > 0);
      if (upper <= k) {
        if (up && upper !== 0n) angle += BigInt(direction);
        break;
      }
      const magnitude: bigint = up ? (upper + k - 1n) / k : lower / k;
      angle += positive ? magnitude : -magnitude;
      lower = lower * nn / dd;
      upper = (upper * nn + dd - 1n) / dd;
      positive = !positive;
    }
    const pi: bigint = SWEEP_PI + (direction > 0 ? 0n : 1n);
    const degrees: F = makeMotionKeyFraction(angle * 360n, pi);
    return divide(
      add(offset, reduced ? sub(fraction(90), degrees) : degrees),
      travel,
    );
  }
}
