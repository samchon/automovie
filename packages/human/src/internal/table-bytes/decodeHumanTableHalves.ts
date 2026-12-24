/**
 * Widen IEEE 754 binary16 bit patterns to numbers. A source table holds finite
 * values only, so the patterns of infinity and not-a-number are refused.
 */
export function decodeHumanTableHalves(bits: Uint16Array): Float32Array {
  const out: Float32Array = new Float32Array(bits.length);
  for (let i: number = 0; i < bits.length; ++i) {
    const exponent: number = (bits[i]! >> 10) & 31;
    if (exponent === 31)
      throw new Error("A source table holds no finite value.");
    const fraction: number = bits[i]! & 1023;
    const size: number =
      exponent === 0
        ? fraction * SUBNORMAL
        : (1024 + fraction) * (1 << (exponent - 1)) * SUBNORMAL;
    out[i] = bits[i]! >> 15 === 0 ? size : -size;
  }
  return out;
}

/** The smallest positive binary16 number. */
const SUBNORMAL: number = 1 / 16_777_216;
