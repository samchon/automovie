import type { IMotionKeyFraction } from "./IMotionKeyFraction";

/** Return the floor of the base-2 logarithm of a positive fraction. */
export function exponent({ numerator, denominator }: IMotionKeyFraction): number {
  const shift: number =
    numerator.toString(2).length - denominator.toString(2).length;
  const below: boolean =
    shift < 0
      ? numerator << BigInt(-shift) < denominator
      : numerator < denominator << BigInt(shift);
  return below ? shift - 1 : shift;
}
