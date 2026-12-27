import { horner } from "../horner";
import { toMotionKeyFraction } from "../motionKeyFraction";
import { bitLength } from "../motionKeyFraction/bitLength";
import type { ILocalGrid } from "./ILocalGrid";
import { signAt } from "./signAt";

/**
 * Sign of an integer polynomial at a local second divided by its duration.
 *
 * A common binary shift preserves sign even for coefficients beyond the
 * finite double range. Rounding down to 52 bits costs at most one epsilon
 * per coefficient after scaling. Each Horner step adds two roundings on
 * magnitudes bounded by twice the term count. Multiplication by t cannot
 * amplify earlier errors. Resolve the entire uncertainty band exactly.
 */
export function prepareUnitSign(
  polynomial: readonly bigint[],
  clock?: ILocalGrid,
): (t: number) => number {
  const duration: number = clock?.duration ?? 1;
  const fraction = clock?.fraction ?? toMotionKeyFraction;
  let largest: bigint = 0n;
  for (const coefficient of polynomial) {
    const magnitude: bigint = coefficient < 0n ? -coefficient : coefficient;
    if (magnitude > largest) largest = magnitude;
  }
  const shift: bigint = BigInt(bitLength(largest) - 52);
  const scaled: number[] = polynomial.map(
    (coefficient: bigint): number =>
      Number(coefficient >> shift) * Number.EPSILON,
  );
  const degree: number = scaled.length - 1;
  // A rounded division on [0, 1] moves the argument by at most one epsilon.
  // Each scaled coefficient has magnitude at most one, so the derivative
  // has magnitude at most 1 + ... + degree throughout that interval.
  const slope: number = duration === 1 ? 0 : degree * (degree + 1) / 2;
  const error: number = ((4 * degree + 2) * scaled.length + slope) * Number.EPSILON;
  return (t: number): number => {
    const value: number = horner(scaled, degree, t / duration);
    return Math.abs(value) > error
      ? Math.sign(value)
      : signAt(polynomial, fraction(t));
  };
}
