import type { IAutoMovieMesh } from "@automovie/interface";

import { deriveGltfNormals } from "./deriveGltfNormals";
import { measureLength3 } from "./measureLength3";

/** Normalize authored directions before packing and retain the original for residuals. */
export function prepareGltfNormals(
  mesh: IAutoMovieMesh,
  positions: Float32Array,
): Float32Array | null {
  const input: ArrayLike<number> | null = mesh.normals;
  if (input === null) return deriveGltfNormals(mesh, positions);
  if (input.length !== mesh.positions.length) return null;
  const result: Float32Array = new Float32Array(input.length);
  for (let i: number = 0; i < input.length; i += 3) {
    const x: number = input[i]!;
    const y: number = input[i + 1]!;
    const z: number = input[i + 2]!;
    const length: number = measureLength3(x, y, z);
    // Detect overflow or degeneracy of the normal vector length.
    if (length <= 0 || length === Infinity) return null;
    result[i] = x / length;
    result[i + 1] = y / length;
    result[i + 2] = z / length;
  }
  return result;
}
