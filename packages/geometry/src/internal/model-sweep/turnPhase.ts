import {
  addMotionKeyFractions,
  divideMotionKeyFractions,
  toMotionKeyFraction,
  makeMotionKeyFraction,
  MOTION_KEY_ONE,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ISweepRoot } from "./ISweepRoot";
import { SWEEP_PI } from "./SWEEP_PI";
import { SWEEP_SCALE } from "./SWEEP_SCALE";

// Positive travel in the chosen direction. Convert only surviving
// boundaries. The same algebraic root on the same clock is a true tie.
export function turnPhase(
  root: ISweepRoot, quarter: number, from: number, to: number,
): ISweepRoot {
  const start: IMotionKeyFraction = toMotionKeyFraction(from);
  const travel: IMotionKeyFraction = subtractMotionKeyFractions(toMotionKeyFraction(to), start);
  const offset: IMotionKeyFraction = subtractMotionKeyFractions(toMotionKeyFraction(90 * quarter), start);
  if (root.low === root.high && (root.low === 0 || root.low === 1)) {
    const exact: IMotionKeyFraction = divideMotionKeyFractions(addMotionKeyFractions(offset, toMotionKeyFraction(90 * root.low)), travel);
    return { low: roundMotionKeyFraction(exact, -1), high: roundMotionKeyFraction(exact, 1), exact };
  }
  const left: IMotionKeyFraction = bound(
    root.exact ?? root.refined?.[0] ?? toMotionKeyFraction(root.low),
    -1,
  );
  const right: IMotionKeyFraction = bound(
    root.exact ?? root.refined?.[1] ?? toMotionKeyFraction(root.high),
    1,
  );
  const key: string = root.exact
    ? `${root.exact.numerator}/${root.exact.denominator}`
    : root.low === root.high
      ? String(root.low)
      : `${root.equation}@${root.low}`;
  return {
    low: roundMotionKeyFraction(left, -1),
    high: roundMotionKeyFraction(right, 1),
    refined: [left, right],
    equation: `${from}:${to}:${quarter}:${key}`,
  };

  function bound(u: IMotionKeyFraction, side: -1 | 1): IMotionKeyFraction {
    // atan(t) = pi/4 - atan((1-t)/(1+t)) keeps the series argument
    // at most 1/2. (1+t^2) atan'(t) = 1 gives its alternating odd powers. Bound the
    // remainder between successive sums. Round every signed term
    // outward and stop when the entire tail fits in one grid unit.
    const reduced: boolean = 2n * u.numerator > u.denominator;
    const x: IMotionKeyFraction = reduced ? divideMotionKeyFractions(subtractMotionKeyFractions(MOTION_KEY_ONE, u), addMotionKeyFractions(MOTION_KEY_ONE, u)) : u;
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
    const degrees: IMotionKeyFraction = makeMotionKeyFraction(angle * 360n, pi);
    return divideMotionKeyFractions(
      addMotionKeyFractions(offset, reduced ? subtractMotionKeyFractions(toMotionKeyFraction(90), degrees) : degrees),
      travel,
    );
  }
}
