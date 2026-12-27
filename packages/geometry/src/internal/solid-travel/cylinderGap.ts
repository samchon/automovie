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
import { roundedSphereGap } from "./roundedSphereGap";

/**
 * Signed distance of a sphere from a finite cylinder, in the cylinder's
 * axes. Beyond a rim, the two legs are the height past the cap and the
 * excess radial distance. Square twice only after checking both signs.
 */
export function cylinderGap(
  point: readonly IMotionKeyFraction[],
  radius: number,
  half: number,
  sphere: number,
  margin: number,
): readonly [gap: number, sign: number] {
  const x: IMotionKeyFraction = point[0]!;
  const y: IMotionKeyFraction = point[1]!;
  const z: IMotionKeyFraction = point[2]!;
  const r: IMotionKeyFraction = fraction(radius);
  const s: IMotionKeyFraction = fraction(sphere);
  const height: IMotionKeyFraction = subtract(y.numerator < 0n ? scale(y, -1n) : y, fraction(half));
  const radial: IMotionKeyFraction = add(multiply(x, x), multiply(z, z));
  const r2: IMotionKeyFraction = multiply(r, r);
  const radii: IMotionKeyFraction = add(r, s);
  const limit: IMotionKeyFraction = fraction(margin);
  if (compare(radial, r2) <= 0) {
    const cap: IMotionKeyFraction = subtract(height, s);
    return [height.numerator > 0n ? round(cap) : Math.max(round(cap), roundedSphereGap(radial, radii)),
      compare(cap, limit)];
  }
  if (height.numerator <= 0n) {
    const reach: IMotionKeyFraction = add(radii, limit);
    return [roundedSphereGap(radial, radii), compare(radial, multiply(reach, reach))];
  }
  const height2: IMotionKeyFraction = multiply(height, height);
  // On a meridian the radial coordinate is already rational.
  if (x.numerator === 0n || z.numerator === 0n) {
    const axis: IMotionKeyFraction = x.numerator === 0n ? z : x;
    const leg: IMotionKeyFraction = subtract(axis.numerator < 0n ? scale(axis, -1n) : axis, r);
    const square: IMotionKeyFraction = add(height2, multiply(leg, leg));
    const reach: IMotionKeyFraction = add(s, limit);
    return [roundedSphereGap(square, s), compare(square, multiply(reach, reach))];
  }
  const total: IMotionKeyFraction = add(add(radial, r2), height2);
  const product: IMotionKeyFraction = scale(multiply(r2, radial), 4n);
  const side = (gap: IMotionKeyFraction): number => {
    const reach: IMotionKeyFraction = add(gap, s);
    if (reach.numerator < 0n) return 1;
    const difference: IMotionKeyFraction = subtract(total, multiply(reach, reach));
    return difference.numerator < 0n ? -1 : compare(multiply(difference, difference), product);
  };
  const sign: number = side(limit);
  // Rationalize the radial excess before adding the cap height. Monotone
  // rounding encloses the answer between the two rounded leg estimates.
  const excess: IMotionKeyFraction = subtract(radial, r2);
  const estimate = (length: number): number => {
    const leg: IMotionKeyFraction = divide(excess, add(fraction(length), r));
    return roundedSphereGap(add(height2, multiply(leg, leg)), s);
  };
  const outer: number = sqrt(radial, 1);
  const lo: number = outer === Infinity ? round(subtract(height, s)) : estimate(outer);
  const hi: number = estimate(sqrt(radial, -1));
  if (Object.is(lo, hi)) return [lo, sign];
  const grid: ReturnType<typeof binary64TimeGrid> = binary64TimeGrid();
  let low: bigint = grid.index(lo);
  let high: bigint = grid.index(Math.min(hi, Number.MAX_VALUE));
  if (hi === Infinity && side(fraction(Number.MAX_VALUE)) > 0) return [Infinity, sign];
  while (high - low > 1n) {
    const mid: bigint = (low + high) >> 1n;
    const order: number = side(fraction(grid.time(mid)));
    if (order === 0) return [grid.time(mid), sign];
    if (order > 0) low = mid;
    else high = mid;
  }
  const a: number = grid.time(low);
  const b: number = grid.time(high);
  const middle: number = side(scale(add(fraction(a), fraction(b)), 1n, 2n));
  const value: number = middle < 0 || (middle === 0 && (low & 1n) === 0n) ? a : b;
  return [value === 0 && side(fraction(0)) < 0 ? -0 : value, sign];
}
