import type { IFastWindingBvh } from "./IFastWindingBvh";

/** Fold the original box endpoints bottom-up without computing winding moments. */
export function fillFastWindingBounds(
  bvh: IFastWindingBvh,
  triBounds: Float64Array,
  nodeBounds: Float64Array,
): void {
  for (let i: number = bvh.nodeCount - 1; i >= 0; --i) {
    const count: number = bvh.count[i]!;
    const start: number = bvh.start[i]!;
    const source: Float64Array = count ? triBounds : nodeBounds;
    for (let a: number = 0; a < 3; ++a) {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let j: number = 0; j < (count || 2); ++j) {
        const id: number = count
          ? bvh.order[start + j]!
          : j
            ? bvh.right[i]!
            : bvh.left[i]!;
        low = Math.min(low, source[6 * id + a]!);
        high = Math.max(high, source[6 * id + a + 3]!);
      }
      nodeBounds[6 * i + a] = low;
      nodeBounds[6 * i + a + 3] = high;
    }
  }
}
