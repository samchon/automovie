import type { IAutoMovieMesh } from "@automovie/interface";
import { BufferAttribute, BufferGeometry } from "three";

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
  const geometry: BufferGeometry = new BufferGeometry();
  try {
    geometry.setAttribute("position", new BufferAttribute(points, 3));
    geometry.setAttribute("normal", new BufferAttribute(normals, 3));
    if (mesh.indices && referenced) {
      geometry.setIndex(mesh.indices);
      for (const index of mesh.indices) referenced[index] = 1;
    }
    geometry.computeVertexNormals();
    for (let i: number = 0; i < normals.length; i += 3) {
      if (referenced && referenced[i / 3] === 0) {
        normals[i + 2] = 1;
        continue;
      }
      const x: number = normals[i]!;
      const y: number = normals[i + 1]!;
      const z: number = normals[i + 2]!;
      // Detect binary32 normal computation overflow or degenerate zero sum.
      if (
        Math.abs(x) === Infinity ||
        Math.abs(y) === Infinity ||
        Math.abs(z) === Infinity ||
        (x === 0 && y === 0 && z === 0)
      )
        return null;
    }
    return normals;
  } finally {
    geometry.dispose();
  }
}
