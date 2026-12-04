import type { IMotionKeyFraction } from "./IMotionKeyFraction";

export function exponent({ numerator, denominator }: IMotionKeyFraction): number {
  const shift: number =
    numerator.toString(2).length - denominator.toString(2).length;
  const below: boolean =
    shift < 0
      ? numerator << BigInt(-shift) < denominator
      : numerator < denominator << BigInt(shift);
  return below ? shift - 1 : shift;
}
