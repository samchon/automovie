/**
 * Neighbouring cells within one bin of a query on the scalp.
 *
 * Each bit represents one of the 27 cells in z, y, x order. In eighths of
 * a bin the gap from a query subcell to a cell on the left is its index,
 * and on the right seven minus that index. A squared gap above 64 is
 * at least 65, leaving over 0.007 bin for rounding at metre scales.
 * Boundary cases stay in the exact distance test.
 */
export function prepareHumanScalpFootprint(): (x: number, y: number, z: number) => number {
  const masks: Uint32Array = new Uint32Array(512);
  for (let k: number = 0; k < 8; ++k)
    for (let j: number = 0; j < 8; ++j)
      for (let i: number = 0; i < 8; ++i) {
        let mask: number = 0;
        for (let n: number = 0; n < 27; ++n) {
          const x: number = gap(i, n % 3);
          const y: number = gap(j, Math.floor(n / 3) % 3);
          const z: number = gap(k, Math.floor(n / 9));
          if (x * x + y * y + z * z <= 64) mask |= 1 << n;
        }
        masks[i + 8 * j + 64 * k] = mask;
      }
  // Fractions in a negative bin can round up to exactly one.
  return (x: number, y: number, z: number): number =>
    masks[Math.min(7, Math.floor(8 * x)) +
      8 * Math.min(7, Math.floor(8 * y)) +
      64 * Math.min(7, Math.floor(8 * z))]!;
}

function gap(index: number, direction: number): number {
  return direction === 0 ? index : direction === 1 ? 0 : 7 - index;
}
