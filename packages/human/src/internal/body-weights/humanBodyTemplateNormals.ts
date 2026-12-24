/** Share the registered donor's area-weighted normals across both transfers. */
export function humanBodyTemplateNormals(
  positions: Float64Array,
  indices: ArrayLike<number>,
): Float64Array {
  // Unit vertex normals weighted by area, as libigl's `per_vertex_normals`
  // gives by default.
  const normals: Float64Array = new Float64Array(positions.length);
  for (let index: number = 0; index + 2 < indices.length; index += 3) {
    const a: number = indices[index]! * 3;
    const b: number = indices[index + 1]! * 3;
    const c: number = indices[index + 2]! * 3;
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const vx: number = positions[c]! - positions[a]!;
    const vy: number = positions[c + 1]! - positions[a + 1]!;
    const vz: number = positions[c + 2]! - positions[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    for (const at of [a, b, c]) {
      normals[at] = normals[at]! + nx;
      normals[at + 1] = normals[at + 1]! + ny;
      normals[at + 2] = normals[at + 2]! + nz;
    }
  }
  for (let i: number = 0; i < normals.length; i += 3) {
    const length: number = Math.hypot(
      normals[i]!,
      normals[i + 1]!,
      normals[i + 2]!,
    );
    if (length === 0) continue;
    normals[i] = normals[i]! / length;
    normals[i + 1] = normals[i + 1]! / length;
    normals[i + 2] = normals[i + 2]! / length;
  }
  return normals;
}
