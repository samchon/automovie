import { horner } from "../horner";
import { toMotionKeyFraction } from "../motionKeyFraction";
import { bitLength } from "../motionKeyFraction/bitLength";
import { signAt } from "./signAt";

/**
 * Sign of a fixed integer polynomial at a binary64 argument in [0, 1].
 *
 * A common binary shift preserves sign even for coefficients beyond the
 * finite double range. Rounding down to 52 bits costs at most one epsilon
 * per coefficient after scaling. Each Horner step adds two roundings on
 * magnitudes bounded by twice the term count. Multiplication by t cannot
 * amplify earlier errors. Resolve the entire uncertainty band exactly.
 */
export function prepareUnitSign(
  polynomial: readonly bigint[],
): (t: number) => number {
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
  const error: number = (4 * degree + 2) * scaled.length * Number.EPSILON;
  return (t: number): number => {
    const value: number = horner(scaled, degree, t);
    return Math.abs(value) > error
      ? Math.sign(value)
      : signAt(polynomial, toMotionKeyFraction(t));
  };
}
