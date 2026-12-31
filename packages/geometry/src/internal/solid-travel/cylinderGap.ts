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
  const r: IMotionKeyFraction = toMotionKeyFraction(radius);
  const s: IMotionKeyFraction = toMotionKeyFraction(sphere);
  const height: IMotionKeyFraction = subtractMotionKeyFractions(y.numerator < 0n ? scaleMotionKeyFraction(y, -1n) : y, toMotionKeyFraction(half));
  const radial: IMotionKeyFraction = addMotionKeyFractions(multiplyMotionKeyFractions(x, x), multiplyMotionKeyFractions(z, z));
  const r2: IMotionKeyFraction = multiplyMotionKeyFractions(r, r);
  const radii: IMotionKeyFraction = addMotionKeyFractions(r, s);
  const limit: IMotionKeyFraction = toMotionKeyFraction(margin);
  if (compareMotionKeyFractions(radial, r2) <= 0) {
    const cap: IMotionKeyFraction = subtractMotionKeyFractions(height, s);
    return [height.numerator > 0n ? roundMotionKeyFraction(cap) : Math.max(roundMotionKeyFraction(cap), roundedSphereGap(radial, radii)),
      compareMotionKeyFractions(cap, limit)];
  }
  if (height.numerator <= 0n) {
    const reach: IMotionKeyFraction = addMotionKeyFractions(radii, limit);
    return [roundedSphereGap(radial, radii), compareMotionKeyFractions(radial, multiplyMotionKeyFractions(reach, reach))];
  }
  const height2: IMotionKeyFraction = multiplyMotionKeyFractions(height, height);
  // On a meridian the radial coordinate is already rational.
  if (x.numerator === 0n || z.numerator === 0n) {
    const axis: IMotionKeyFraction = x.numerator === 0n ? z : x;
    const leg: IMotionKeyFraction = subtractMotionKeyFractions(axis.numerator < 0n ? scaleMotionKeyFraction(axis, -1n) : axis, r);
    const square: IMotionKeyFraction = addMotionKeyFractions(height2, multiplyMotionKeyFractions(leg, leg));
    const reach: IMotionKeyFraction = addMotionKeyFractions(s, limit);
    return [roundedSphereGap(square, s), compareMotionKeyFractions(square, multiplyMotionKeyFractions(reach, reach))];
  }
  const total: IMotionKeyFraction = addMotionKeyFractions(addMotionKeyFractions(radial, r2), height2);
  const product: IMotionKeyFraction = scaleMotionKeyFraction(multiplyMotionKeyFractions(r2, radial), 4n);
  const side = (gap: IMotionKeyFraction): number => {
    const reach: IMotionKeyFraction = addMotionKeyFractions(gap, s);
    if (reach.numerator < 0n) return 1;
    const difference: IMotionKeyFraction = subtractMotionKeyFractions(total, multiplyMotionKeyFractions(reach, reach));
    return difference.numerator < 0n ? -1 : compareMotionKeyFractions(multiplyMotionKeyFractions(difference, difference), product);
  };
  const sign: number = side(limit);
  // Rationalize the radial excess before adding the cap height. Monotone
  // rounding encloses the answer between the two rounded leg estimates.
  const excess: IMotionKeyFraction = subtractMotionKeyFractions(radial, r2);
  const estimate = (length: number): number => {
    const leg: IMotionKeyFraction = divideMotionKeyFractions(excess, addMotionKeyFractions(toMotionKeyFraction(length), r));
    return roundedSphereGap(addMotionKeyFractions(height2, multiplyMotionKeyFractions(leg, leg)), s);
  };
  const outer: number = sqrtMotionKeyFraction(radial, 1);
  const lo: number = outer === Infinity ? roundMotionKeyFraction(subtractMotionKeyFractions(height, s)) : estimate(outer);
  const hi: number = estimate(sqrtMotionKeyFraction(radial, -1));
  if (Object.is(lo, hi)) return [lo, sign];
  const grid: ReturnType<typeof binary64TimeGrid> = binary64TimeGrid();
  let low: bigint = grid.index(lo);
  let high: bigint = grid.index(Math.min(hi, Number.MAX_VALUE));
  if (hi === Infinity && side(toMotionKeyFraction(Number.MAX_VALUE)) > 0) return [Infinity, sign];
  while (high - low > 1n) {
    const mid: bigint = (low + high) >> 1n;
    const order: number = side(toMotionKeyFraction(grid.time(mid)));
    if (order === 0) return [grid.time(mid), sign];
    if (order > 0) low = mid;
    else high = mid;
  }
  const a: number = grid.time(low);
  const b: number = grid.time(high);
  const middle: number = side(scaleMotionKeyFraction(addMotionKeyFractions(toMotionKeyFraction(a), toMotionKeyFraction(b)), 1n, 2n));
  const value: number = middle < 0 || (middle === 0 && (low & 1n) === 0n) ? a : b;
  return [value === 0 && side(toMotionKeyFraction(0)) < 0 ? -0 : value, sign];
}
