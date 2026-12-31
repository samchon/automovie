import {
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { binary64TimeGrid } from "../exact-polynomials/solveUnitPolynomialRoots";

/**
 * Round sqrt(distanceSquared) minus the radii just once.
 *
 * Subtracting radii from a rounded centre distance can erase a strict crossing.
 * Search the ordered binary64 words using exact squared comparisons.
 */
export function roundedSphereGap(
  distanceSquared: IMotionKeyFraction,
  radii: IMotionKeyFraction,
): number {
  // Rationalize the difference. Even when the two lengths nearly cancel,
  // dividing by their sum encloses the gap in just a few adjacent values.
  const difference: IMotionKeyFraction = subtractMotionKeyFractions(distanceSquared, multiplyMotionKeyFractions(radii, radii));
  if (difference.numerator === 0n) return 0;
  if (distanceSquared.numerator === 0n) return roundMotionKeyFraction(scaleMotionKeyFraction(radii, -1n));
  if (radii.numerator === 0n) return sqrtMotionKeyFraction(distanceSquared, 0);
  const grid: ReturnType<typeof binary64TimeGrid> = binary64TimeGrid();
  const upperRoot: number = sqrtMotionKeyFraction(distanceSquared, 1);
  const lowerRoot: number = sqrtMotionKeyFraction(distanceSquared, -1);
  const lowerSum: IMotionKeyFraction = addMotionKeyFractions(radii, toMotionKeyFraction(lowerRoot));
  const highRatio: IMotionKeyFraction = divideMotionKeyFractions(difference, lowerSum);
  const lowRatio: IMotionKeyFraction = upperRoot === Infinity
    ? toMotionKeyFraction(0)
    : divideMotionKeyFractions(difference, addMotionKeyFractions(radii, toMotionKeyFraction(upperRoot)));
  const positive: boolean = difference.numerator > 0n;
  let lo: bigint = grid.index(roundMotionKeyFraction(positive ? lowRatio : highRatio, -1));
  let hi: bigint = grid.index(roundMotionKeyFraction(positive ? highRatio : lowRatio, 1));
  const side = (gap: IMotionKeyFraction): number => {
    const length: IMotionKeyFraction = addMotionKeyFractions(radii, gap);
    return length.numerator < 0n ? -1 : compareMotionKeyFractions(multiplyMotionKeyFractions(length, length), distanceSquared);
  };
  // Detect overflow of the signed separation before reading a witness.
  if (grid.time(lo) === -Infinity) {
    ++lo;
    if (side(toMotionKeyFraction(grid.time(lo))) > 0) return -Infinity;
  }
  if (grid.time(hi) === Infinity) {
    --hi;
    if (side(toMotionKeyFraction(grid.time(hi))) < 0) return Infinity;
  }
  while (hi - lo > 1n) {
    const mid: bigint = (lo + hi) >> 1n;
    const value: number = grid.time(mid);
    const sign: number = side(toMotionKeyFraction(value));
    if (sign === 0) return value;
    if (sign < 0) lo = mid;
    else hi = mid;
  }
  const lower: number = grid.time(lo);
  const upper: number = grid.time(hi);
  const middle: number = side(scaleMotionKeyFraction(addMotionKeyFractions(toMotionKeyFraction(lower), toMotionKeyFraction(upper)), 1n, 2n));
  const gap: number = middle > 0 || (middle === 0 && (lo & 1n) === 0n) ? lower : upper;
  return gap === 0 && !positive ? -0 : gap;
}
