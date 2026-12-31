import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { shewchukTwoProductSum } from "../binary64/shewchuk/shewchukTwoProductSum";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { exactPlaneHeight } from "./exactPlaneHeight";

// All product bits then lie between 2^-904 and 2^801. The expansion is
// overwritten on every call and consumed before any other function can read it.
const LOWER: number = powerOfTwo(-400);
const UPPER: number = powerOfTwo(400);
const PRODUCTS: Float64Array = new Float64Array(4);

export function planeHeight(
  origin: number,
  slopeX: number,
  slopeZ: number,
  x: number,
  z: number,
): number {
  const flatX: boolean = slopeX === 0 || x === 0;
  const flatZ: boolean = slopeZ === 0 || z === 0;
  if (flatX && flatZ) return origin;
  if (origin === 0 && flatX) return slopeZ * z;
  if (origin === 0 && flatZ) return slopeX * x;
  if (fits(origin) && fits(slopeX) && fits(x) && fits(slopeZ) && fits(z)) {
    shewchukTwoProductSum(slopeX, x, slopeZ, z, PRODUCTS);
    const high: number = origin + PRODUCTS[3]!;
    const carry: number = sumError(origin, PRODUCTS[3]!, high);
    const low: number = carry + PRODUCTS[2]! + PRODUCTS[1]! + PRODUCTS[0]!;
    const height: number = high + low;
    const rest: number = sumError(high, low, height);
    // Bound the three rounded additions in low and both endpoint additions.
    // Only accept a result if both endpoints round back to it.
    const error: number = 8 * Number.EPSILON * (
      Math.abs(carry) + Math.abs(PRODUCTS[2]!) +
      Math.abs(PRODUCTS[1]!) + Math.abs(PRODUCTS[0]!)
    );
    if (height + (rest - error) === height && height + (rest + error) === height)
      return height;
  }
  return roundMotionKeyFraction(exactPlaneHeight(origin, slopeX, slopeZ, x, z));
}

function fits(value: number): boolean {
  return value === 0 || (Math.abs(value) >= LOWER && Math.abs(value) <= UPPER);
}

function sumError(a: number, b: number, sum: number): number {
  const part: number = sum - a;
  return a - (sum - part) + (b - part);
}
