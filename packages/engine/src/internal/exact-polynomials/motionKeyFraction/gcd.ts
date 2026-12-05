/**
 * Return the greatest common divisor of two integers' magnitudes.
 *
 * Takes a shortcut when either is a power of two, as binary64 denominators are.
 */
export function gcd(a: bigint, b: bigint): bigint {
  if (a < 0n) a = -a;
  if (b < 0n) b = -b;
  if (a === 0n || a === b) return b;
  if (b === 0n) return a;
  if (a === 1n || b === 1n) return 1n;
  // A binary64 denominator is a power of two. The low bit gives the
  // highest power of two that divides the other operand.
  if ((b & (b - 1n)) === 0n) {
    const lowBit: bigint = a & -a;
    return lowBit < b ? lowBit : b;
  }
  if ((a & (a - 1n)) === 0n) {
    const lowBit: bigint = b & -b;
    return lowBit < a ? lowBit : a;
  }
  while (b > 1n) [a, b] = [b, a % b];
  return b === 1n ? 1n : a;
}
