import { AutoMovieGeometryPrimitiveMeshingOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import { UNIT_NORMAL_MISS } from "./UNIT_NORMAL_MISS";

/**
 * Reconstruct missing normals through `@automovie/geometry`
 * (`deriveAreaWeightedNormals32`) so glTF export agrees to 0 ULPs with Render's
 * unsplit and split shading without coupling exchange to `three`.
 *
 * Isolated vertices have no shading consumer and receive a legal unit axis.
 * A referenced vertex whose weighted sum vanishes has no determined direction
 * and is refused.
 */
export function deriveGltfNormals(
  mesh: IAutoMovieMesh,
  points: Float32Array,
): Float32Array | null {
  const referenced: Uint8Array | null = mesh.indices
    ? new Uint8Array(points.length / 3)
    : null;
  if (mesh.indices && referenced) {
    for (const index of mesh.indices) referenced[index] = 1;
  }
  const normals: Float32Array =
    AutoMovieGeometryPrimitiveMeshingOperations.deriveAreaWeightedNormals32(
      points,
      mesh.indices,
    );
  for (let i: number = 0; i < normals.length; i += 3) {
    if (referenced && referenced[i / 3] === 0) {
      normals[i + 2] = 1;
      continue;
    }
    const x: number = normals[i]!;
    const y: number = normals[i + 1]!;
    const z: number = normals[i + 2]!;
    // The sum of a corner without area vanishes, and one that overflows is not finite.
    const validUnit: boolean =
      Math.abs(Math.sqrt(x * x + y * y + z * z) - 1) <= UNIT_NORMAL_MISS;
    if (!validUnit) return null;
  }
  return normals;
}
