import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { exponent } from "./exponent";
import { onGrid } from "./onGrid";

/**
 * Round the square root of a nonnegative fraction to binary64.
 *
 * `direction` rounds as in `roundMotionKeyFraction`, decided by exact
 * integer-square comparisons.
 */
export function sqrtMotionKeyFraction(a: IMotionKeyFraction, direction: -1 | 0 | 1): number {
  if (a.numerator === 0n) return 0;
  const grid: number = Math.max(-1074, Math.floor(exponent(a) / 2) - 52);
  if (grid > 971) return direction < 0 ? Number.MAX_VALUE : Infinity;
  const { numerator, denominator }: IMotionKeyFraction = onGrid(
    a,
    2 * grid,
  );
  let mantissa: bigint = integerSqrt(numerator / denominator);
  if (direction > 0 && mantissa * mantissa * denominator < numerator)
    ++mantissa;
  if (direction === 0) {
    const twiceMid: bigint = 2n * mantissa + 1n;
    const boundary: bigint = twiceMid * twiceMid * denominator;
    if (
      4n * numerator > boundary ||
      (4n * numerator === boundary && (mantissa & 1n) !== 0n)
    )
      ++mantissa;
  }
  return Number(mantissa) * 2 ** grid;
}

/**
 * Return the floor of an integer's square root.
 *
 * Newton iteration from an upper power of two.
 */
function integerSqrt(value: bigint): bigint {
  if (value <= 1n) return value;
  let upper: bigint = 1n << BigInt(Math.ceil(value.toString(2).length / 2));
  for (;;) {
    const next: bigint = (upper + value / upper) >> 1n;
    if (next >= upper) return upper;
    upper = next;
  }
}
