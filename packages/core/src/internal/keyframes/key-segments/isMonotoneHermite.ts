import {
  absMotionKeyFraction,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import type { IHermiteRate } from "./IHermiteRate";
import { hermiteRateCoefficients } from "./hermiteRateCoefficients";
import { squareMotionKeyFraction } from "./squareMotionKeyFraction";

/** Fritsch and Carlson 1980, Lemma 2, without normalized-slope rounding. */
export function isMonotoneHermite(
  slope: IMotionKeyFraction,
  m0: IMotionKeyFraction,
  m1: IMotionKeyFraction,
): boolean {
  if (m0.numerator === 0n && m1.numerator === 0n) return true;
  if (slope.numerator === 0n) return false;
  if (slope.numerator < 0n)
    return isMonotoneHermite(absMotionKeyFraction(slope), scaleMotionKeyFraction(m0, -1n), scaleMotionKeyFraction(m1, -1n));
  if (m0.numerator < 0n || m1.numerator < 0n) return false;
  const { a, b, c }: IHermiteRate = hermiteRateCoefficients(slope, m0, m1);
  return (
    a.numerator <= 0n ||
    b.numerator >= 0n ||
    addMotionKeyFractions(scaleMotionKeyFraction(a, 2n), b).numerator <= 0n ||
    compareMotionKeyFractions(scaleMotionKeyFraction(multiplyMotionKeyFractions(a, c), 4n), squareMotionKeyFraction(b)) >= 0
  );
}
