import { bitLength } from "../exact-polynomials/motionKeyFraction/bitLength";
import { partitionMeshOrdinals } from "../spatial-search/partitionMeshOrdinals";

type Point = readonly [bigint, bigint, bigint];

/**
 * Maximize an exact support product. Build a tree only for a large set
 * queried repeatedly. Small simplices use the declaration-order scan.
 */
export function prepareGridSupport(points: readonly Point[]): (way: Point) => Point {
  const count = points.length;
  const order = count >= 64 ? new Int32Array(count) : null;
  const boxes: bigint[] = [];
  const right: number[] = [];
  let calls = 0;

  function build(first: number, end: number): number {
    const node = right.length;
    right.push(0);
    let width = -1n, split = 0;
    for (let k = 0; k < 3; ++k) {
      let lo = points[order![first]!]![k]!, hi = lo;
      for (let p = first + 1; p < end; ++p) {
        const v = points[order![p]!]![k]!;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      boxes.push(lo, hi);
      if (hi - lo > width) {
        width = hi - lo;
        split = k;
      }
    }
    if (end - first > 8) {
      const mid = (first + end) >>> 1;
      partitionMeshOrdinals(order!, mid, first, end - 1, (a, b) => {
        const x = points[a]![split]!, y = points[b]![split]!;
        return x < y ? -1 : x > y ? 1 : a - b;
      });
      build(first, mid);
      right[node] = build(mid, end);
    }
    return node;
  }

  return ([x, y, z]) => {
    const i = x < 0n ? 0 : 1, j = y < 0n ? 2 : 3, k = z < 0n ? 4 : 5;
    let best = 0;
    let value: bigint | undefined;
    if (order && ++calls === 5) {
      for (let p = 0; p < count; ++p) order[p] = p;
      build(0, count);
    }
    if (right.length) visit(0, 0, count);
    else if (y === 0n && z === 0n && (x === 1n || x === -1n)) {
      const positive = x === 1n;
      for (let p = 0; p < count; ++p) {
        const v = points[p]![0];
        if (value === undefined || (positive ? v > value : v < value)) {
          best = p;
          value = v;
        }
      }
    } else {
      // Removing a common power of two preserves every dot product comparison.
      if (count >= 8 && BigInt.asUintN(64, x) === 0n &&
        BigInt.asUintN(64, y) === 0n && BigInt.asUintN(64, z) === 0n) {
        const d = x | y | z;
        if (d !== 0n) {
          const shift = BigInt(bitLength(d & -d) - 1);
          x >>= shift;
          y >>= shift;
          z >>= shift;
        }
      }
      for (let p = 0; p < count; ++p) consider(p);
    }
    return points[best]!;

    function consider(at: number): void {
      const point = points[at]!;
      const dot = point[0] * x + point[1] * y + point[2] * z;
      if (value === undefined || dot > value || (dot === value && at < best)) {
        best = at;
        value = dot;
      }
    }

    function bound(node: number): bigint {
      const at = 6 * node;
      return boxes[at + i]! * x + boxes[at + j]! * y + boxes[at + k]! * z;
    }

    function visit(node: number, first: number, end: number): void {
      const other = right[node]!;
      if (!other) {
        for (let p = first; p < end; ++p) consider(order![p]!);
        return;
      }
      const mid = (first + end) >>> 1;
      const a = bound(node + 1), b = bound(other);
      if (a >= b) {
        if (value === undefined || a >= value) visit(node + 1, first, mid);
        if (b >= value!) visit(other, mid, end);
      } else {
        if (value === undefined || b >= value) visit(other, mid, end);
        if (a >= value!) visit(node + 1, first, mid);
      }
    }
  };
}
