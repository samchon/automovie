import type { IArchetypeMassArithmeticDyadic } from "./IArchetypeMassArithmeticDyadic";

/**
 * Round an exact rational to nearest binary64, ties to even, including
 * subnormals.
 */
export function quotientArchetypeMassArithmetic(
  numerator: IArchetypeMassArithmeticDyadic,
  denominator: IArchetypeMassArithmeticDyadic,
): number {
  if (numerator.significand === 0n) return 0;
  const negative: boolean =
    numerator.significand < 0n !== denominator.significand < 0n;
  const n: bigint =
    numerator.significand < 0n ? -numerator.significand : numerator.significand;
  const d: bigint =
    denominator.significand < 0n
      ? -denominator.significand
      : denominator.significand;
  const bitDifference: number = n.toString(2).length - d.toString(2).length;
  let exponent: number =
    bitDifference + numerator.exponent - denominator.exponent;
  if (
    bitDifference >= 0
      ? n < d << BigInt(bitDifference)
      : n << BigInt(-bitDifference) < d
  )
    exponent--;
  if (exponent > 1023) return negative ? -Infinity : Infinity;
  if (exponent < -1075) return negative ? -0 : 0;
  const power: number = Math.max(exponent - 52, -1074);
  const shift: number = numerator.exponent - denominator.exponent - power;
  const top: bigint = shift >= 0 ? n << BigInt(shift) : n;
  const bottom: bigint = shift < 0 ? d << BigInt(-shift) : d;
  let rounded: bigint = top / bottom;
  const remainder: bigint = top % bottom;
  if (
    2n * remainder > bottom ||
    (2n * remainder === bottom && (rounded & 1n) !== 0n)
  )
    rounded++;
  const value: number = Number(rounded) * 2 ** power;
  return negative ? -value : value;
}
