/**
 * Return the floor of an integer's square root.
 *
 * Newton iteration from an upper power of two.
 */
export function integerSqrt(value: bigint): bigint {
  if (value <= 1n) return value;
  let upper: bigint = 1n << BigInt(Math.ceil(value.toString(2).length / 2));
  for (;;) {
    const next: bigint = (upper + value / upper) >> 1n;
    if (next >= upper) return upper;
    upper = next;
  }
}
