import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Bound contiguous blocks of triangles without changing their winding or
 * visitation order. Select the two opposite box corners in the direction
 * of the plane normal. Subtract the query centre before multiplying, just
 * as at a vertex, so a plane through a seam keeps the same half-open sign.
 */
export function prepareGarmentSectionRanges(
  positions: Float64Array,
  indices: Uint32Array,
  up: IAutoMovieVector3,
): (center: IAutoMovieVector3) => Uint32Array[] {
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
  const x: number = up.x < 0 ? 3 : 0;
  const y: number = up.y < 0 ? 3 : 0;
  const z: number = up.z < 0 ? 3 : 0;
  return (center) => {
    const spans: Uint32Array[] = [];
    function visit(node: number): void {
      const base: number = 6 * node;
      if (bounds[base] === Infinity) return;
      const low: number = up.x * (bounds[base + x]! - center.x) +
        up.y * (bounds[base +
          1 +
          y]! -
          center.y) + up.z * (bounds[base +
          2 +
          z]! -
          center.z);
      if (low > 0) return;
      const high: number = up.x * (bounds[base + 3 - x]! - center.x) +
        up.y * (bounds[base + 4 -
          y]! -
          center.y) + up.z * (bounds[base + 5 -
          z]! -
          center.z);
      if (high <= 0) return;
      if (node >= leaves) {
        const start: number = (node - leaves) * size;
        spans.push(indices.subarray(start, start + size));
      } else {
        visit(2 * node);
        visit(2 * node + 1);
      }
    }
    visit(1);
    return spans;
  };
}
