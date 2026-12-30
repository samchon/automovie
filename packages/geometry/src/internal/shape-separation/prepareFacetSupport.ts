import { partitionMeshOrdinals } from "../spatial-search/partitionMeshOrdinals";

/**
 * Index the corners once for a run of supporting directions.
 *
 * A box's extreme corner maximizes each product separately. With the same
 * order of products and sums as the leaf scan, monotone rounding preserves
 * this upper bound even when the projections nearly cancel.
 */
export function prepareFacetSupport(
  vertices: Float64Array,
): (x: number, y: number, z: number) => number {
  const count = vertices.length / 3;
  const order = new Int32Array(count);
  for (let i = 0; i < count; ++i) order[i] = i;
  // Split at the median down to eight points. Each leaf then has at least four.
  const bounds = new Float64Array(6 * Math.ceil(count / 2));
  const right = new Int32Array(Math.ceil(count / 2));
  let nodes = 0;
  build(0, count);

  function build(first: number, end: number): number {
    const node = nodes++;
    const base = 6 * node;
    let axis = 0;
    let width = -1;
    for (let k = 0; k < 3; ++k) {
      let low = Infinity;
      let high = -Infinity;
      for (let i = first; i < end; ++i) {
        const v = vertices[3 * order[i]! + k]!;
        if (v < low) low = v;
        if (v > high) high = v;
      }
      bounds[base + k] = low;
      bounds[base + k + 3] = high;
      if (high - low > width) {
        width = high - low;
        axis = k;
      }
    }
    if (end - first > 8) {
      const mid = (first + end) >>> 1;
      partitionMeshOrdinals(order, mid, first, end - 1, (a, b) =>
        vertices[3 * a + axis]! - vertices[3 * b + axis]! || a - b);
      build(first, mid);
      right[node] = build(mid, end);
    }
    return node;
  }

  return (x, y, z) => {
    let most = -Infinity;
    let at = 0;
    const i = x < 0 ? 0 : 3, j = y < 0 ? 1 : 4, k = z < 0 ? 2 : 5;
    visit(0, 0, count);
    return at;

    function bound(node: number): number {
      const base = 6 * node;
      return bounds[base + i]! * x + bounds[base + j]! * y + bounds[base + k]! * z;
    }

    function visit(node: number, first: number, end: number): void {
      const second = right[node]!;
      if (second === 0) {
        for (let p = first; p < end; ++p) {
          const index = order[p]!;
          const o = 3 * index;
          const value = vertices[o]! * x + vertices[o + 1]! * y + vertices[o + 2]! * z;
          if (value > most || (value === most && index < at)) {
            most = value;
            at = index;
          }
        }
        return;
      }
      const mid = (first + end) >>> 1;
      const a = bound(node + 1), b = bound(second);
      // An equal product can still replace a later vertex in the original order.
      if (a >= b) {
        if (!(a < most)) visit(node + 1, first, mid);
        if (!(b < most)) visit(second, mid, end);
      } else {
        if (!(b < most)) visit(second, mid, end);
        if (!(a < most)) visit(node + 1, first, mid);
      }
    }
  };
}
