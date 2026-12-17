/**
 * Compute area-weighted unit vertex normals over indexed triangle topology
 * into a caller-owned buffer with zero heap allocations (#5154).
 *
 * Accumulate triangle cross products in binary64 and normalize each vertex
 * sum, leaving zero sums at zero. Partial edits preserve this accumulation
 * order. Render uploads supplied normals to its Float32 attributes. When
 * omitted, Three computes normals with Float32 partial sums, so the two
 * paths can round differently.
 */
export function computeHumanAreaWeightedNormals(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  out: Float64Array,
): Float64Array {
  out.fill(0);
  const triLen: number = indices.length;
  for (let f: number = 0; f < triLen; f += 3) {
    const a: number = 3 * indices[f]!;
    const b: number = 3 * indices[f + 1]!;
    const c: number = 3 * indices[f + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const abx: number = positions[b]! - ax;
    const aby: number = positions[b + 1]! - ay;
    const abz: number = positions[b + 2]! - az;
    const acx: number = positions[c]! - ax;
    const acy: number = positions[c + 1]! - ay;
    const acz: number = positions[c + 2]! - az;
    const nx: number = aby * acz - abz * acy;
    const ny: number = abz * acx - abx * acz;
    const nz: number = abx * acy - aby * acx;
    out[a] = out[a]! + nx;
    out[a + 1] = out[a + 1]! + ny;
    out[a + 2] = out[a + 2]! + nz;
    out[b] = out[b]! + nx;
    out[b + 1] = out[b + 1]! + ny;
    out[b + 2] = out[b + 2]! + nz;
    out[c] = out[c]! + nx;
    out[c + 1] = out[c + 1]! + ny;
    out[c + 2] = out[c + 2]! + nz;
  }
  const len: number = out.length;
  for (let v: number = 0; v < len; v += 3) {
    const nx: number = out[v]!;
    const ny: number = out[v + 1]!;
    const nz: number = out[v + 2]!;
    const magSq: number = nx * nx + ny * ny + nz * nz;
    if (magSq > 0) {
      const inv: number = 1 / Math.sqrt(magSq);
      out[v] = nx * inv;
      out[v + 1] = ny * inv;
      out[v + 2] = nz * inv;
    } else if (nx !== 0 || ny !== 0 || nz !== 0) {
      const mag: number = Math.hypot(nx, ny, nz);
      if (mag > 0) {
        const inv: number = 1 / mag;
        out[v] = nx * inv;
        out[v + 1] = ny * inv;
        out[v + 2] = nz * inv;
      }
    }
  }
  return out;
}
