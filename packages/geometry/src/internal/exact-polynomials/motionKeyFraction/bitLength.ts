/** Return the exact binary bit length of a positive bigint without string allocation. */
export function bitLength(value: bigint): number {
  if (value <= 0xffffffffn) return 32 - Math.clz32(Number(value));
  if (value <= 0xffffffffffffffffn)
    return 64 - Math.clz32(Number(value >> 32n));
  let n: bigint = value;
  let bits: number = 0;
  let step: number = 64;
  while (true) {
    const next: bigint = n >> BigInt(step);
    if (next === 0n) break;
    n = next;
    bits += step;
    step <<= 1;
  }
  for (step >>= 1; step >= 64; step >>= 1) {
    const next: bigint = n >> BigInt(step);
    if (next !== 0n) {
      n = next;
      bits += step;
    }
  }
  if (n > 0xffffffffn) {
    bits += 32;
    n >>= 32n;
  }
  return bits + 32 - Math.clz32(Number(n));
}
