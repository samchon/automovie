import type { IMotionKeyFraction } from "./IMotionKeyFraction";
import { absMotionKeyFraction } from "./absMotionKeyFraction";
import { exponent } from "./exponent";
import { onGrid } from "./onGrid";

/** Round on the binary64 grid using the quotient and exact remainder. */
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
