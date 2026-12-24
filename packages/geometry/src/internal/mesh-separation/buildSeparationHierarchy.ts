import type { IAutoMovieVector3 } from "@automovie/interface";

import { partitionMeshOrdinals } from "../spatial-search/partitionMeshOrdinals";
import type { IPreparedSeparationNode } from "./IPreparedSeparationNode";
import type { IResidentTriangle } from "./IResidentTriangle";

/** Partition by box extent while preserving the public builder's stable leaf order. */
export function buildSeparationHierarchy(
  triangles: readonly IResidentTriangle[],
): IPreparedSeparationNode {
  const n: number = triangles.length;
  const order: Int32Array = new Int32Array(n);
  const slab: Float64Array = new Float64Array(9 * n);
  const lowX: Float64Array = slab.subarray(0, n);
  const lowY: Float64Array = slab.subarray(n, 2 * n);
  const lowZ: Float64Array = slab.subarray(2 * n, 3 * n);
  const highX: Float64Array = slab.subarray(3 * n, 4 * n);
  const highY: Float64Array = slab.subarray(4 * n, 5 * n);
  const highZ: Float64Array = slab.subarray(5 * n, 6 * n);
  const centreX: Float64Array = slab.subarray(6 * n, 7 * n);
  const centreY: Float64Array = slab.subarray(7 * n, 8 * n);
  const centreZ: Float64Array = slab.subarray(8 * n, 9 * n);
  const centres: readonly [Float64Array, Float64Array, Float64Array] = [
    centreX,
    centreY,
    centreZ,
  ];
  for (let i: number = 0; i < n; ++i) {
    const t: IResidentTriangle = triangles[i]!;
    const id: number = t.id;
    order[i] = id;
    const tl: number[] = t.low;
    const th: number[] = t.high;
    const tc: number[] = t.centre;
    lowX[id] = tl[0]!;
    lowY[id] = tl[1]!;
    lowZ[id] = tl[2]!;
    highX[id] = th[0]!;
    highY[id] = th[1]!;
    highZ[id] = th[2]!;
    centreX[id] = tc[0]!;
    centreY[id] = tc[1]!;
    centreZ[id] = tc[2]!;
  }

  function makeCompare(
    a0: number,
    a1: number,
    a2: number,
  ): (a: number, b: number) => number {
    const c0: Float64Array = centres[a0]!;
    if (a1 < 0) {
      return (a: number, b: number): number => {
        const va: number = c0[a]!;
        const vb: number = c0[b]!;
        if (va < vb) return -1;
        if (va > vb) return 1;
        return a - b;
      };
    }
    const c1: Float64Array = centres[a1]!;
    if (a2 < 0) {
      return (a: number, b: number): number => {
        const va0: number = c0[a]!;
        const vb0: number = c0[b]!;
        if (va0 < vb0) return -1;
        if (va0 > vb0) return 1;
        const va1: number = c1[a]!;
        const vb1: number = c1[b]!;
        if (va1 < vb1) return -1;
        if (va1 > vb1) return 1;
        return a - b;
      };
    }
    const c2: Float64Array = centres[a2]!;
    return (a: number, b: number): number => {
      const va0: number = c0[a]!;
      const vb0: number = c0[b]!;
      if (va0 < vb0) return -1;
      if (va0 > vb0) return 1;
      const va1: number = c1[a]!;
      const vb1: number = c1[b]!;
      if (va1 < vb1) return -1;
      if (va1 > vb1) return 1;
      const va2: number = c2[a]!;
      const vb2: number = c2[b]!;
      if (va2 < vb2) return -1;
      if (va2 > vb2) return 1;
      return a - b;
    };
  }

  function build(
    from: number,
    to: number,
    p0: number,
    p1: number,
    p2: number,
    priorCompare?: (a: number, b: number) => number,
  ): IPreparedSeparationNode {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = from; i < to; ++i) {
      const id: number = order[i]!;
      const lx: number = lowX[id]!;
      const ly: number = lowY[id]!;
      const lz: number = lowZ[id]!;
      const hx: number = highX[id]!;
      const hy: number = highY[id]!;
      const hz: number = highZ[id]!;
      if (lx < minX) minX = lx;
      if (ly < minY) minY = ly;
      if (lz < minZ) minZ = lz;
      if (hx > maxX) maxX = hx;
      if (hy > maxY) maxY = hy;
      if (hz > maxZ) maxZ = hz;
    }
    const corners: [IAutoMovieVector3, IAutoMovieVector3] = [
      { x: minX, y: minY, z: minZ },
      { x: maxX, y: maxY, z: maxZ },
    ];
    const len: number = to - from;
    if (len <= 12) {
      if (priorCompare === undefined)
        return { type: "leaf", corners, triangles };
      // Partition establishes membership. Restore the parent's stable order
      // for the first failed witness and the exact shared work budget.
      const leaf: Int32Array = order.subarray(from, to).sort(priorCompare);
      const out: IResidentTriangle[] = new Array<IResidentTriangle>(len);
      for (let k: number = 0; k < len; ++k) out[k] = triangles[leaf[k]!]!;
      return {
        type: "leaf",
        corners,
        triangles: out,
      };
    }
    let axis: number = 0;
    let bestSpan: number = maxX - minX;
    const spanY: number = maxY - minY;
    if (spanY > bestSpan) {
      axis = 1;
      bestSpan = spanY;
    }
    const spanZ: number = maxZ - minZ;
    if (spanZ > bestSpan) axis = 2;

    let n1: number = -1;
    let n2: number = -1;
    if (p0 >= 0 && p0 !== axis) {
      n1 = p0;
      if (p1 >= 0 && p1 !== axis) n2 = p1;
      else if (p2 >= 0 && p2 !== axis) n2 = p2;
    } else if (p1 >= 0 && p1 !== axis) {
      n1 = p1;
      if (p2 >= 0 && p2 !== axis) n2 = p2;
    } else if (p2 >= 0 && p2 !== axis) {
      n1 = p2;
    }
    const compare: (a: number, b: number) => number =
      axis === p0 && n1 === p1 && n2 === p2 && priorCompare !== undefined
        ? priorCompare
        : makeCompare(axis, n1, n2);
    const middle: number = from + (len >> 1);
    partitionMeshOrdinals(order, middle, from, to - 1, compare);
    return {
      type: "branch",
      corners,
      left: build(from, middle, axis, n1, n2, compare),
      right: build(middle, to, axis, n1, n2, compare),
    };
  }
  return build(0, n, -1, -1, -1);
}
