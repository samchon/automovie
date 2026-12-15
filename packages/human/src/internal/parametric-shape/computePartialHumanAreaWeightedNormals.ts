import type { IHumanVertexTriangleAdjacency } from "./IHumanVertexTriangleAdjacency";

/**
 * Recompute area-weighted unit vertex normals for a subset of affected vertices
 * by summing each vertex's ascending incident triangles directly from
 * `positions` (#5154).
 *
 * Summing incident triangles in ascending triangle index order matches the
 * exact binary64 accumulation order of `computeHumanAreaWeightedNormals` bit
 * for bit (`Object.is`) with zero floating-point cancellation drift.
 *
 * @returns Total incident triangle corner evaluations performed.
 */
export function computePartialHumanAreaWeightedNormals(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  adjacency: IHumanVertexTriangleAdjacency,
  vertices: Uint32Array,
  count: number,
  out: Float64Array,
): number {
  const starts: Uint32Array = adjacency.starts;
  const triangles: Uint32Array = adjacency.triangles;
  let evaluated: number = 0;

  for (let i: number = 0; i < count; ++i) {
    const v: number = vertices[i]!;
    const start: number = starts[v]!;
    const end: number = starts[v + 1]!;
    let sx: number = 0;
    let sy: number = 0;
    let sz: number = 0;
    for (let e: number = start; e < end; ++e) {
      const base: number = 3 * triangles[e]!;
      const a: number = 3 * indices[base]!;
      const b: number = 3 * indices[base + 1]!;
      const c: number = 3 * indices[base + 2]!;
      const ax: number = positions[a]!;
      const ay: number = positions[a + 1]!;
      const az: number = positions[a + 2]!;
      const abx: number = positions[b]! - ax;
      const aby: number = positions[b + 1]! - ay;
      const abz: number = positions[b + 2]! - az;
      const acx: number = positions[c]! - ax;
      const acy: number = positions[c + 1]! - ay;
      const acz: number = positions[c + 2]! - az;
      sx += aby * acz - abz * acy;
      sy += abz * acx - abx * acz;
      sz += abx * acy - aby * acx;
    }
    evaluated += end - start;
    const vo: number = 3 * v;
    const magSq: number = sx * sx + sy * sy + sz * sz;
    if (magSq > 0) {
      const inv: number = 1 / Math.sqrt(magSq);
      out[vo] = sx * inv;
      out[vo + 1] = sy * inv;
      out[vo + 2] = sz * inv;
    } else if (sx !== 0 || sy !== 0 || sz !== 0) {
      const mag: number = Math.hypot(sx, sy, sz);
      if (mag > 0) {
        const inv: number = 1 / mag;
        out[vo] = sx * inv;
        out[vo + 1] = sy * inv;
        out[vo + 2] = sz * inv;
      } else {
        out[vo] = 0;
        out[vo + 1] = 0;
        out[vo + 2] = 0;
      }
    } else {
      out[vo] = 0;
      out[vo + 1] = 0;
      out[vo + 2] = 0;
    }
  }
  return evaluated;
}
