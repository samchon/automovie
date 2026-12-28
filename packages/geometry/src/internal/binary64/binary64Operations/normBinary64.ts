import { hypotBinary64 } from "./hypotBinary64";

/**
 * Compute the Euclidean norm of an arbitrary-length numeric sequence identically
 * on every IEEE 754 binary64 host.
 *
 * Uses `hypotBinary64` up to four entries and max-magnitude scaling with Kahan
 * compensated summation above four entries, using O(1) auxiliary space and
 * avoiding intermediate underflow or overflow.
 *
 * @param values Real components in a common unit.
 * @returns Nonnegative Euclidean length (`0` for empty input; `Infinity` if any
 *   component is infinite or the scaled norm overflows).
 */
export function normBinary64(values: ArrayLike<number>): number {
  const length: number = values.length;
  if (length === 0) return 0;
  if (length === 1) return Math.abs(values[0]!);
  if (length === 2) return hypotBinary64(values[0]!, values[1]!);
  if (length === 3) return hypotBinary64(values[0]!, values[1]!, values[2]!);
  if (length === 4)
    return hypotBinary64(values[0]!, values[1]!, values[2]!, values[3]!);
  let scale: number = 0;
  for (let i: number = 0; i < length; ++i) {
    const abs: number = Math.abs(values[i]!);
    if (abs > scale) scale = abs;
  }
  // Return immediately on exact zero or overflowed component without forming Infinity / Infinity.
  if (scale === 0 || scale === Infinity) return scale;
  let sum: number = 0;
  let lost: number = 0;
  for (let i: number = 0; i < length; ++i) {
    const ratio: number = values[i]! / scale;
    const term: number = ratio * ratio - lost;
    const next: number = sum + term;
    lost = next - sum - term;
    sum = next;
  }
  return scale * Math.sqrt(sum);
}
