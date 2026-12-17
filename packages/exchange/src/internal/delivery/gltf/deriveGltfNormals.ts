import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Reconstruct missing normals with Render's area-weighted, indexed shading.
 *
 * Three r187 stores both positions and each partial sum in float32 attributes.
 * An unindexed triangle visits each vertex just once. Isolated vertices have
 * no shading consumer and receive a legal unit axis. A referenced vertex
 * whose weighted sum vanishes has no determined direction and is refused.
 *
 * @see https://github.com/mrdoob/three.js/blob/r187/src/core/BufferGeometry.js
 */
export function deriveGltfNormals(
  mesh: IAutoMovieMesh,
  points: Float32Array,
): Float32Array | null {
  const normals: Float32Array = new Float32Array(points.length);
  const referenced: Uint8Array | null = mesh.indices
    ? new Uint8Array(points.length / 3)
    : null;
  const count: number = mesh.indices?.length ?? points.length / 3;
  for (let i: number = 0; i < count; i += 3) {
    const a: number = 3 * (mesh.indices?.[i] ?? i);
    const b: number = 3 * (mesh.indices?.[i + 1] ?? i + 1);
    const c: number = 3 * (mesh.indices?.[i + 2] ?? i + 2);
    const x: number = points[c]! - points[b]!;
    const y: number = points[c + 1]! - points[b + 1]!;
    const z: number = points[c + 2]! - points[b + 2]!;
    const u: number = points[a]! - points[b]!;
    const v: number = points[a + 1]! - points[b + 1]!;
    const w: number = points[a + 2]! - points[b + 2]!;
    const nx: number = y * w - z * v;
    const ny: number = z * u - x * w;
    const nz: number = x * v - y * u;
    for (let j: number = i; j < i + 3; ++j) {
      const k: number = 3 * (mesh.indices?.[j] ?? j);
      if (referenced) referenced[k / 3] = 1;
      normals[k] = normals[k]! + nx;
      normals[k + 1] = normals[k + 1]! + ny;
      normals[k + 2] = normals[k + 2]! + nz;
    }
  }
  for (let i: number = 0; i < normals.length; i += 3) {
    if (referenced && referenced[i / 3] === 0) {
      normals[i + 2] = 1;
      continue;
    }
    const x: number = normals[i]!;
    const y: number = normals[i + 1]!;
    const z: number = normals[i + 2]!;
    const scale: number = 1 / Math.sqrt(x * x + y * y + z * z);
    if (!(scale > 0 && Number.isFinite(scale))) return null;
    normals[i] = x * scale;
    normals[i + 1] = y * scale;
    normals[i + 2] = z * scale;
  }
  return normals;
}
