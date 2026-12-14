import { powBinary64 } from "../../binary64/binary64Operations";

export function roundDyadicQuotient(n: bigint, d: bigint, e: number): number {
  // One quotient and remainder on the 53-bit or subnormal grid round to
  // nearest even without Number division or double rounding.
  if (n === 0n) return 0;
  let power: number = n.toString(2).length - d.toString(2).length;
  if (power >= 0 ? n < d << BigInt(power) : n << BigInt(-power) < d) power--;
  const grid: number = Math.max(-1074, power + e - 52),
    shift: number = e - grid;
  const numerator: bigint = shift >= 0 ? n << BigInt(shift) : n,
    denominator: bigint = shift >= 0 ? d : d << BigInt(-shift);
  let quotient: bigint = numerator / denominator;
  const twiceRemainder: bigint = 2n * (numerator % denominator);
  if (
    twiceRemainder > denominator ||
    (twiceRemainder === denominator && (quotient & 1n) === 1n)
  )
    quotient++;
  return Number(quotient) * powBinary64(2, grid);
}
