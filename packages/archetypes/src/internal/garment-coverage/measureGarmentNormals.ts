import type { IGarmentWearerTopology } from "./IGarmentWearerTopology";

/**
 * Unit area-weighted normals of the wound skin by physical point, zero where
 * they cancel. A seam point gathers the distinct triangles of every copy, so
 * both sides of the seam share one direction.
 */
export function measureGarmentNormals(
  skin: ArrayLike<number>,
  topology: Pick<IGarmentWearerTopology, "points" | "corners" | "faces" | "distinct">,
  normals: Float64Array = new Float64Array(3 * topology.points),
  observe?: (face: number, x: number, y: number, z: number) => void,
): Float64Array {
  const { corners, faces, distinct } = topology;
  normals.fill(0);
  for (let t: number = 0; t < distinct.length; ++t) {
    if (!distinct[t]) continue;
    const a: number = 3 * corners[3 * t]!;
    const b: number = 3 * corners[3 * t + 1]!;
    const c: number = 3 * corners[3 * t + 2]!;
    const ux: number = skin[b]! - skin[a]!;
    const uy: number = skin[b + 1]! - skin[a + 1]!;
    const uz: number = skin[b + 2]! - skin[a + 2]!;
    const vx: number = skin[c]! - skin[a]!;
    const vy: number = skin[c + 1]! - skin[a + 1]!;
    const vz: number = skin[c + 2]! - skin[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    observe?.(t, nx, ny, nz);
    for (let j: number = 0; j < 3; ++j) {
      const p: number = 3 * faces[3 * t + j]!;
      normals[p]! += nx;
      normals[p + 1]! += ny;
      normals[p + 2]! += nz;
    }
  }
  for (let i: number = 0; i < normals.length; i += 3) {
    const length: number = Math.hypot(
      normals[i]!,
      normals[i + 1]!,
      normals[i + 2]!,
    );
    if (!(length > 0)) continue;
    normals[i]! /= length;
    normals[i + 1]! /= length;
    normals[i + 2]! /= length;
  }
  return normals;
}
