import { AutoMovieGeometryPrimitiveMeshingOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import { UNIT_NORMAL_MISS } from "./UNIT_NORMAL_MISS";

/**
 * Reconstruct missing normals through `@automovie/geometry`
 * (`deriveAreaWeightedNormals32`) so glTF export agrees to 0 ULPs with Render's
 * unsplit and split shading without coupling exchange to `three`.
 *
 * Isolated vertices have no shading consumer and receive a legal unit axis.
 * A referenced vertex whose weighted sum vanishes has no determined direction.
 * It receives the same axis and is told once per mesh.
 */
export function deriveGltfNormals(
  mesh: IAutoMovieMesh,
  points: Float32Array,
  tell: (reason: string) => void,
): Float32Array {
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
  let told: boolean = false;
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
    if (validUnit) continue;
    normals.set([0, 0, 1], i);
    if (told) continue;
    told = true;
    tell(
      "The faces around a vertex give it no normal. It is written along +Z.",
    );
  }
  return normals;
}
