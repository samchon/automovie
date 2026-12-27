import {
  addMotionKeyFractions as add,
  compareMotionKeyFractions as compare,
  divideMotionKeyFractions as divide,
  multiplyMotionKeyFractions as multiply,
  roundMotionKeyFraction as round,
  scaleMotionKeyFraction as scale,
  sqrtMotionKeyFraction as sqrt,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as fraction,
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
  const difference: IMotionKeyFraction = subtract(distanceSquared, multiply(radii, radii));
  if (difference.numerator === 0n) return 0;
  if (distanceSquared.numerator === 0n) return round(scale(radii, -1n));
  if (radii.numerator === 0n) return sqrt(distanceSquared, 0);
  const grid: ReturnType<typeof binary64TimeGrid> = binary64TimeGrid();
  const upperRoot: number = sqrt(distanceSquared, 1);
  const lowerRoot: number = sqrt(distanceSquared, -1);
  const lowerSum: IMotionKeyFraction = add(radii, fraction(lowerRoot));
  const highRatio: IMotionKeyFraction = divide(difference, lowerSum);
  const lowRatio: IMotionKeyFraction = upperRoot === Infinity
    ? fraction(0)
    : divide(difference, add(radii, fraction(upperRoot)));
  const positive: boolean = difference.numerator > 0n;
  let lo: bigint = grid.index(round(positive ? lowRatio : highRatio, -1));
  let hi: bigint = grid.index(round(positive ? highRatio : lowRatio, 1));
  const side = (gap: IMotionKeyFraction): number => {
    const length: IMotionKeyFraction = add(radii, gap);
    return length.numerator < 0n ? -1 : compare(multiply(length, length), distanceSquared);
  };
  // Detect overflow of the signed separation before reading a witness.
  if (grid.time(lo) === -Infinity) {
    ++lo;
    if (side(fraction(grid.time(lo))) > 0) return -Infinity;
  }
  if (grid.time(hi) === Infinity) {
    --hi;
    if (side(fraction(grid.time(hi))) < 0) return Infinity;
  }
  while (hi - lo > 1n) {
    const mid: bigint = (lo + hi) >> 1n;
    const value: number = grid.time(mid);
    const sign: number = side(fraction(value));
    if (sign === 0) return value;
    if (sign < 0) lo = mid;
    else hi = mid;
  }
  const lower: number = grid.time(lo);
  const upper: number = grid.time(hi);
  const middle: number = side(scale(add(fraction(lower), fraction(upper)), 1n, 2n));
  const gap: number = middle > 0 || (middle === 0 && (lo & 1n) === 0n) ? lower : upper;
  return gap === 0 && !positive ? -0 : gap;
}
