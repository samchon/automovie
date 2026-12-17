/**
 * Prepare a direction for the double next to a finite `x` toward positive (`1`)
 * or negative (`-1`) infinity, by its bit pattern.
 */
export function prepareFirstProjectileContactAdjacent(
  direction: 1 | -1,
): (
  x: number,
) => number {
  const smallest: number =
    direction > 0 ? Number.MIN_VALUE : -Number.MIN_VALUE;
  return (x: number): number => {
    if (x === 0) return smallest;
    const bits: DataView = new DataView(new ArrayBuffer(8));
    bits.setFloat64(0, x);
    const high: number = bits.getUint32(0);
    const low: number = bits.getUint32(4);

    // The magnitude's bits grow away from zero and shrink toward it.
    if (x > 0 === direction > 0) {
      bits.setUint32(4, low + 1);
      bits.setUint32(0, high + (low === 0xffffffff ? 1 : 0));
    } else {
      bits.setUint32(4, low - 1);
      bits.setUint32(0, high - (low === 0 ? 1 : 0));
    }
    return bits.getFloat64(0);
  };
}
