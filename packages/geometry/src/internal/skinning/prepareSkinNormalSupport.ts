import { accumulateSkinNormals } from "./accumulateSkinNormals";
import { subtractUnitNormals } from "./subtractUnitNormals";

/**
 * Index the complete fan of each physical point and the render copies that
 * share its normal. Independent pose readers share only this incidence.
 */
export function prepareSkinNormalSupport(
  vertex: Int32Array,
  faces: Int32Array,
  slots: Int32Array,
): () => ReadSupport {
  const first: Int32Array = new Int32Array(vertex.length).fill(-1);
  const next: Int32Array = new Int32Array(faces.length);
  for (let k: number = faces.length - 1; k >= 0; --k) {
    const v: number = faces[k]!;
    next[k] = first[v]!;
    first[v] = k;
  }
  // Each representative is its own first copy.
  const copy: Int32Array = new Int32Array(vertex.length).fill(-1);
  for (let i: number = vertex.length - 1; i >= 0; --i) {
    const v: number = vertex[i]!;
    if (v === i) continue;
    copy[i] = copy[v]!;
    copy[v] = i;
  }
  return (): ReadSupport => {
    const seen: Uint8Array = new Uint8Array(vertex.length);
    const needed: Uint8Array = new Uint8Array(vertex.length);
    const queued: Uint8Array = new Uint8Array(faces.length / 3);
    const triangles: Int32Array = new Int32Array(queued.length);
    const others: Float64Array = new Float64Array(3 * vertex.length);
    const points: number[] = [];
    const rim: number[] = [];
    const extra: number[] = [];
    const copies: number[] = [];

    return (moved, contactRows, read, before, positions, normals) => {
      let count: number = 0;
      try {
        for (const i of moved) include(vertex[i]!);
        // Only the initial points moved. Their neighbours change normals,
        // and the neighbours' complete fans supply the two area sums.
        const moving: number = points.length;
        for (let i: number = 0; i < moving; ++i)
          for (let k: number = first[points[i]!]!; k >= 0; k = next[k]!) {
            const t: number = k - k % 3;
            include(faces[t]!);
            include(faces[t + 1]!);
            include(faces[t + 2]!);
          }
        for (const v of points) {
          for (let i: number = v; i >= 0; i = copy[i]!) copies.push(i);
          if (slots[v] === -1) needed[v] = 1;
          for (let k: number = first[v]!; k >= 0; k = next[k]!) {
            const f: number = Math.floor(k / 3);
            if (queued[f]) continue;
            queued[f] = 1;
            triangles[count++] = 3 * f;
            for (let j: number = 3 * f; j < 3 * f + 3; ++j) {
              const corner: number = faces[j]!;
              if (seen[corner] || needed[corner]) continue;
              needed[corner] = 1;
              rim.push(corner);
            }
          }
        }
        // Strain rows already have positions and matrices. Additional
        // contact rows have positions only.
        if (contactRows) for (const v of contactRows) needed[v] = 0;
        const affected: Int32Array = new Int32Array(copies.length);
        if (preferScan(copies.length, vertex.length)) {
          let at: number = 0;
          for (let i: number = 0; i < vertex.length; ++i)
            if (seen[vertex[i]!]) affected[at++] = i;
        } else {
          affected.set(copies);
          affected.sort();
        }
        for (const i of affected) if (slots[i] === -1) extra.push(i);
        const matrices: number = extra.length;
        for (const i of rim) if (slots[i] === -1 && needed[i]) extra.push(i);
        if (extra.length) {
          const requested: Int32Array = Int32Array.from(extra);
          requested.subarray(matrices).sort();
          read(requested, matrices, needed);
        }
        // Sum in source order, including when almost every face moves.
        const changed: Int32Array = triangles.subarray(0, count);
        if (preferScan(count, queued.length)) {
          let at: number = 0;
          for (let f: number = 0; f < queued.length; ++f)
            if (queued[f]) changed[at++] = 3 * f;
        } else changed.sort();
        accumulateSkinNormals(faces, changed, positions, normals, points, rim);
        accumulateSkinNormals(faces, changed, before, others, points, rim);
        for (const v of points) subtractUnitNormals(normals, others, 3 * v);
        return affected;
      } finally {
        for (const v of points) {
          seen[v] = 0;
          needed[v] = 0;
        }
        for (const v of rim) needed[v] = 0;
        for (let i: number = 0; i < count; ++i) queued[triangles[i]! / 3] = 0;
        points.length = 0;
        copies.length = 0;
        extra.length = 0;
        rim.length = 0;
      }
    };

    function include(v: number): void {
      if (seen[v]) return;
      seen[v] = 1;
      points.push(v);
    }
  };
}

/** Compare one linear pass with the comparison count of a sparse sort. */
function preferScan(count: number, length: number): boolean {
  return count > 1 && count * (32 - Math.clz32(count - 1)) >= length;
}

type ReadSupport = (
  moved: readonly number[],
  contactRows: Int32Array | undefined,
  read: (vertices: Int32Array, matrices: number, needed: Uint8Array) => void,
  before: Float64Array,
  positions: Float64Array,
  normals: Float64Array,
) => Int32Array;
