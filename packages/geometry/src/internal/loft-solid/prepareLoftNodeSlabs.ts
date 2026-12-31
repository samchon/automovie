import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Conservative oriented slab bounds for every BVH node in a lofted solid:
 * five `Float64` numbers per node `[ux, uy, uz, lo, hi]`.
 *
 * When a node's triangles form a coherent sloped patch
 * (`||sum(n_k A_k)|| / sum(A_k) >= 0.7`) whose oriented slab is strictly thinner
 * than `0.35 * min(aabbExtent)`, `(ux, uy, uz)` is scaled strictly below unit
 * norm (`1 / (len * (1 + 8 * EPS))`) and `[lo, hi]` encloses every vertex
 * projection with binary64 rounding margin. Returns `undefined` when no node in
 * the solid benefits from an oriented slab so traversal stays AABB-only.
 */
export function prepareLoftNodeSlabs(
  positions: Float64Array,
  triangles: Int32Array,
  nodes: Int32Array,
  bounds: Float64Array,
  dipoles: Float64Array,
  precomputedAreas?: Float64Array,
): Float64Array | undefined {
  const count: number = nodes.length / 2;
  const slabs: Float64Array = new Float64Array(5 * count);
  const triStart: Int32Array = new Int32Array(count);
  const triEnd: Int32Array = new Int32Array(count);
  const hasAreas: boolean =
    precomputedAreas !== undefined && precomputedAreas.length >= count;
  const areaSum: Float64Array = hasAreas
    ? precomputedAreas!
    : new Float64Array(count);

  // Children follow their parent in the hierarchy, so reverse order visits children first.
  for (let node: number = count - 1; node >= 0; --node) {
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second > 0) {
      triStart[node] = Math.min(triStart[first]!, triStart[second]!);
      triEnd[node] = Math.max(triEnd[first]!, triEnd[second]!);
      if (!hasAreas) areaSum[node] = areaSum[first]! + areaSum[second]!;
    } else {
      const end: number = first - second;
      triStart[node] = first;
      triEnd[node] = end;
      if (!hasAreas) {
        let total: number = 0;
        for (let k: number = first; k < end; ++k) {
          const a: number = 3 * triangles[3 * k]!;
          const b: number = 3 * triangles[3 * k + 1]!;
          const c: number = 3 * triangles[3 * k + 2]!;
          const ux: number = positions[b]! - positions[a]!;
          const uy: number = positions[b + 1]! - positions[a + 1]!;
          const uz: number = positions[b + 2]! - positions[a + 2]!;
          const vx: number = positions[c]! - positions[a]!;
          const vy: number = positions[c + 1]! - positions[a + 1]!;
          const vz: number = positions[c + 2]! - positions[a + 2]!;
          const cx: number = (uy * vz - uz * vy) / 2;
          const cy: number = (uz * vx - ux * vz) / 2;
          const cz: number = (ux * vy - uy * vx) / 2;
          total += hypotBinary64(cx, cy, cz);
        }
        areaSum[node] = total;
      }
    }
  }

  // A vertex has the same projection in every incident triangle of this node.
  // Node numbers come from the signed child indices. Reserve zero for unseen.
  const projected: Uint32Array = new Uint32Array(positions.length / 3);
  let useful: number = 0;
  for (let node: number = 0; node < count; ++node) {
    const s: number = 5 * node;
    slabs[s + 3] = -Infinity;
    slabs[s + 4] = Infinity;
    const b6: number = 6 * node;
    const dx: number = bounds[b6 + 3]! - bounds[b6]!;
    const dy: number = bounds[b6 + 4]! - bounds[b6 + 1]!;
    const dz: number = bounds[b6 + 5]! - bounds[b6 + 2]!;
    const minSpan: number = Math.min(dx, dy, dz);
    if (minSpan <= 0) continue;
    const d: number = 7 * node;
    const ax: number = dipoles[d]!;
    const ay: number = dipoles[d + 1]!;
    const az: number = dipoles[d + 2]!;
    const totalArea: number = areaSum[node]!;
    const len: number = hypotBinary64(ax, ay, az);
    if (totalArea <= 0 || len < MIN_SLAB_COHERENCE * totalArea) continue;
    // Scale strictly below unit length so |u · (q - p)| <= ||q - p|| holds in exact arithmetic.
    const invLen: number = 1 / (len * (1 + 8 * Number.EPSILON));
    const ux: number = ax * invLen;
    const uy: number = ay * invLen;
    const uz: number = az * invLen;
    const normSq: number = ux * ux + uy * uy + uz * uz;
    if (normSq > 0 && normSq <= 1) {
      let lo: number = Infinity;
      let hi: number = -Infinity;
      const start: number = triStart[node]!;
      const end: number = triEnd[node]!;
      // A slab only grows, so one that is too thick already needs no more vertices.
      const thick: number = MAX_SLAB_TO_AABB * minSpan;
      for (let k: number = start; k < end && hi - lo < thick; ++k) {
        const t: number = 3 * k;
        for (let corner: number = 0; corner < 3; ++corner) {
          const vertex: number = triangles[t + corner]!;
          if (projected[vertex] === node + 1) continue;
          projected[vertex] = node + 1;
          const v: number = 3 * vertex;
          const px: number = ux * positions[v]!;
          const py: number = uy * positions[v + 1]!;
          const pz: number = uz * positions[v + 2]!;
          const proj: number = px + py + pz;
          const err: number =
            8 * Number.EPSILON * (Math.abs(px) + Math.abs(py) + Math.abs(pz)) +
            Number.MIN_VALUE;
          lo = Math.min(lo, proj - err);
          hi = Math.max(hi, proj + err);
        }
      }
      if (lo <= hi && hi - lo < thick) {
        slabs[s] = ux;
        slabs[s + 1] = uy;
        slabs[s + 2] = uz;
        slabs[s + 3] = lo;
        slabs[s + 4] = hi;
        ++useful;
      }
    }
  }
  return useful > 0 ? slabs : undefined;
}

/** Minimum ratio `||sum(areaVector)|| / sum(||areaVector||)` for a node to emit an oriented slab. */
const MIN_SLAB_COHERENCE: number = 0.7;

/**
 * Maximum ratio of oriented slab thickness to shortest AABB edge for a node to
 * emit a slab. Axis-aligned or nearly cubic curved nodes whose AABB is already
 * tight gain little from an extra slab check and stay unset.
 */
const MAX_SLAB_TO_AABB: number = 0.35;
