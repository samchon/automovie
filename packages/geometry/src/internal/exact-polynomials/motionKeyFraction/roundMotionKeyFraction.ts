import { powBinary64 } from "../../binary64/binary64Operations";
import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { exponent } from "./exponent";
import { onGrid } from "./onGrid";

/**
 * Round a fraction to binary64.
 *
 * `direction` 0 rounds to nearest with ties to even, 1 rounds up and -1 rounds
 * down. A magnitude beyond the finite range becomes `Infinity`, or
 * `Number.MAX_VALUE` when rounding toward zero.
 */
export function roundMotionKeyFraction(
  a: IMotionKeyFraction,
  direction: -1 | 0 | 1 = 0,
): number {
  if (a.numerator === 0n) return 0;
  const negative: boolean = a.numerator < 0n;
  const absNum: bigint = negative ? -a.numerator : a.numerator;
  if (a.denominator === 1n && absNum <= MAX_SAFE_BIGINT)
    return negative ? -Number(absNum) : Number(absNum);
  const absDir: -1 | 0 | 1 = negative
    ? direction === 0
      ? 0
      : direction === 1
        ? -1
        : 1
    : direction;
  const positive: IMotionKeyFraction = negative
    ? { numerator: absNum, denominator: a.denominator }
    : a;
  const grid: number = Math.max(-1074, exponent(positive) - 52);
  if (grid > 971) {
    const bound: number = absDir < 0 ? Number.MAX_VALUE : Infinity;
    return negative ? -bound : bound;
  }
  const { numerator, denominator }: IMotionKeyFraction = onGrid(positive, grid);
  let mantissa: bigint = numerator / denominator;
  const remainder: bigint = numerator - mantissa * denominator;
  if (remainder !== 0n) {
    if (absDir > 0) {
      ++mantissa;
    } else if (absDir === 0) {
      const twice: bigint = remainder << 1n;
      if (
        twice > denominator ||
        (twice === denominator && (mantissa & 1n) !== 0n)
      )
        ++mantissa;
    }
  }
  const value: number = Number(mantissa) * powBinary64(2, grid);
  return negative ? -value : value;
}

const MAX_SAFE_BIGINT: bigint = 0x1fffffffffffffn;
