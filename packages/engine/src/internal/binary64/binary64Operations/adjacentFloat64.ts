import { overflowsBinary64 } from "../overflowsBinary64";

/**
 * Step a finite value one unit in the last place toward positive or negative
 * infinity.
 *
 * Widens a rounded bound outward so it encloses the exact one. Zero steps to
 * the signed smallest subnormal, and the smallest subnormal steps toward zero
 * to a zero of its sign. Throws for an infinite value or a step past
 * `Number.MAX_VALUE`. The word stepping follows double-bits 02e179f4,
 * `double.js`.
 */
export function adjacentFloat64(value: number, upper: boolean): number {
  // A rounded operand that already overflowed has no adjacent finite value.
  if (overflowsBinary64(value))
    throw new Error("Adjacent binary64 needs a representable value.");
  if (value === 0) return upper ? Number.MIN_VALUE : -Number.MIN_VALUE;
  const bits: DataView = new DataView(new ArrayBuffer(8));
  bits.setFloat64(0, value);
  const high: number = bits.getUint32(0);
  const low: number = bits.getUint32(4);
  if (value > 0 === upper) {
    bits.setUint32(0, high + (low === 0xffffffff ? 1 : 0));
    bits.setUint32(4, low + 1);
  } else {
    bits.setUint32(0, high - (low === 0 ? 1 : 0));
    bits.setUint32(4, low - 1);
  }
  const result: number = bits.getFloat64(0);
  if (overflowsBinary64(result))
    throw new Error(
      "Adjacent binary64 beyond the largest finite magnitude is an overflowing infinity.",
    );
  return result;
}
