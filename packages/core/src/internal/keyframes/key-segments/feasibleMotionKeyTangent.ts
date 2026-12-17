import type {
  AutoMovieCoreMotionKeyCurve as Curve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import {
  roundMotionKeyFraction,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import { integerSqrt } from "../../exact-polynomials/motionKeyFraction/integerSqrt";
import type { ILane } from "./ILane";
import type { Interpolation } from "./Interpolation";

/**
 * Find the rates an authored velocity key may take so that both neighboring
 * segments stay monotone with their opposite tangents held, or `null`.
 */
export function feasibleMotionKeyTangent(
  lane: ILane,
  k: number,
  field: "velocity" | "after",
): Curve.IRange | null {
  const key: Interpolation = lane.interpolation[k]!;
  if (key.type !== "velocity") return null;
  let low: number = -Infinity;
  let high: number = Infinity;
  for (const [index, opposite] of [
    [field === "velocity" && k > 0 ? k - 1 : -1, lane.outgoing[k - 1]],
    [
      (field === "after" || key.after === undefined) && k < lane.slopes.length
        ? k
        : -1,
      lane.incoming[k + 1],
    ],
  ] as const) {
    if (index < 0) continue;
    const signed: IMotionKeyFraction = lane.slopes[index]!;
    const negative: boolean = signed.numerator < 0n;
    const held: IMotionKeyFraction = toMotionKeyFraction(
      negative ? -opposite! : opposite!,
    );
    if (held.numerator < 0n) return null;
    const rise: bigint = (negative ? -signed.numerator : signed.numerator) *
      held.denominator;
    const rate: bigint = held.numerator * signed.denominator;
    if (rate > 4n * rise) return null;

    // The middle Bernstein rate 3s - x - h may be negative only if
    // (x + h - 3s)^2 <= xh. The upper boundary always lies on that
    // ellipse. Zero is feasible whenever the held rate h <= 3s.
    // For nonzero radius, scale by 2^1074 so each binary64 rate is on the integer
    // grid. Taking the integer square root now rounds both boundaries
    // inward without losing a single representable candidate.
    const shift: bigint = rate === 0n || rate === 4n * rise ? 0n : 1074n;
    const center: bigint = (6n * rise - rate) << shift;
    const radius: bigint = integerSqrt(
      (3n * rate * (4n * rise - rate)) << (2n * shift),
    );
    const denominator: bigint = (signed.denominator *
      held.denominator) <<
      (shift +
      1n);
    const from: bigint = rate > 3n * rise ? center - radius : 0n;
    const to: bigint = center + radius;
    low = Math.max(low, roundMotionKeyFraction({
      numerator: negative ? -to : from, denominator,
    }, 1));
    high = Math.min(high, roundMotionKeyFraction({
      numerator: negative ? -from : to, denominator,
    }, -1));
  }
  // Rounding the exact interval can overflow binary64.
  return low > high || Math.abs(low) === Infinity || Math.abs(high) === Infinity
    ? null
    : { low, high };
}
