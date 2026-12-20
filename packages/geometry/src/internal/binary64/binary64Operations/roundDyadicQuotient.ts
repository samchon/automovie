import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { powBinary64 } from "./powBinary64";

/**
 * An exact nonnegative rational rounded to the nearest double, ties to even,
 * subnormals included.
 *
 * A zero numerator gives zero.
 */
export function roundDyadicQuotient(
  numerator: IAutoMovieBinary64Dyadic,
  denominator: IAutoMovieBinary64Dyadic,
): number {
  const n: bigint = numerator.significand;
  const d: bigint = denominator.significand;
  if (n === 0n) return 0;
  const bitDifference: number = n.toString(2).length - d.toString(2).length;
  let exponent: number =
    bitDifference + numerator.exponent - denominator.exponent;
  if (
    bitDifference >= 0
      ? n < d << BigInt(bitDifference)
      : n << BigInt(-bitDifference) < d
  )
    exponent--;
  if (exponent > 1023) return Infinity;
  if (exponent < -1075) return 0;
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
  return Number(rounded) * powBinary64(2, power);
}
