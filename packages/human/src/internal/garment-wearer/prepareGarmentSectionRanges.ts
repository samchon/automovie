import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Bound contiguous blocks of triangles without changing their winding or
 * visitation order. The boxes know no direction, so one tree serves every
 * plane across the same skin.
 *
 * A reader states how it computes the height of a place over its plane, and is
 * asked with the lowest and the highest corner of a box. Rounding keeps the
 * order of sums and products, so no vertex of a block leaves these two heights
 * and the reader's own rule for a vertex on the plane holds for a block.
 */
export function prepareGarmentSectionRanges(
  positions: ArrayLike<number>,
  indices: Uint32Array,
): (
  up: IAutoMovieVector3,
  height: (x: number, y: number, z: number) => number,
  meets: (low: number, high: number) => boolean,
) => (readonly [start: number, stop: number])[] {
  // Each leaf groups 32 consecutive triangles, preserving the original cut order.
  const size: number = 3 * 32;
  let leaves: number = 1;
  while (leaves * size < indices.length) leaves *= 2;
  const bounds = new Float64Array(12 * leaves);
  for (let node = leaves; node < 2 * leaves; ++node) {
    const start: number = (node - leaves) * size;
    const stop: number = Math.min(start + size, indices.length);
    for (let k = 0; k < 3; ++k) {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let at = start; at < stop; ++at) {
        const value: number = positions[3 * indices[at]! + k]!;
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
      bounds[6 * node + k] = low;
      bounds[6 * node + k + 3] = high;
    }
  }
  for (let node = leaves - 1; node > 0; --node)
    for (let k = 0; k < 3; ++k) {
      const a: number = 12 * node + k;
      bounds[6 * node + k] = Math.min(bounds[a]!, bounds[a + 6]!);
      bounds[6 * node + k + 3] = Math.max(bounds[a + 3]!, bounds[a + 9]!);
    }
  return (up, height, meets) => {
    const x: number = up.x < 0 ? 3 : 0;
    const y: number = up.y < 0 ? 3 : 0;
    const z: number = up.z < 0 ? 3 : 0;
    const spans: (readonly [number, number])[] = [];
    function visit(node: number): void {
      const base: number = 6 * node;
      if (bounds[base] === Infinity) return;
      if (!meets(
        height(bounds[base + x]!, bounds[base + 1 + y]!, bounds[base + 2 + z]!),
        height(bounds[base + 3 - x]!, bounds[base + 4 - y]!, bounds[base + 5 - z]!),
      )) return;
      if (node >= leaves) {
        const start: number = (node - leaves) * size;
        spans.push([start, Math.min(start + size, indices.length)]);
      } else {
        visit(2 * node);
        visit(2 * node + 1);
      }
    }
    visit(1);
    return spans;
  };
}
