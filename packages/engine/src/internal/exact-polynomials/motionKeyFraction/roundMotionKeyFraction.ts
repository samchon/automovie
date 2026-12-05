import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { absMotionKeyFraction } from "./absMotionKeyFraction";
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
  if (a.numerator < 0n)
    return -roundMotionKeyFraction(
      absMotionKeyFraction(a),
      direction === 0 ? 0 : direction === 1 ? -1 : 1,
    );
  const grid: number = Math.max(-1074, exponent(a) - 52);
  if (grid > 971) return direction < 0 ? Number.MAX_VALUE : Infinity;
  const { numerator, denominator }: IMotionKeyFraction = onGrid(
    a,
    grid,
  );
  let mantissa: bigint = numerator / denominator;
  const remainder: bigint = numerator % denominator;
  if (
    (direction > 0 && remainder !== 0n) ||
    (direction === 0 &&
      (2n * remainder > denominator ||
        (2n * remainder === denominator && (mantissa & 1n) !== 0n)))
  )
    ++mantissa;
  return Number(mantissa) * 2 ** grid;
}
