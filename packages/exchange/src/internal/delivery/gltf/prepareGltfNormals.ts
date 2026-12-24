import type { IAutoMovieMesh } from "@automovie/interface";

import { deriveGltfNormals } from "./deriveGltfNormals";
import { measureLength3 } from "./measureLength3";

/**
 * Normalize authored directions before packing and retain the original for
 * residuals. A vertex whose normal has no direction takes the one of its faces.
 *
 * @param tell Receives what the source lacks, once per mesh.
 */
export function prepareGltfNormals(
  mesh: IAutoMovieMesh,
  positions: Float32Array,
  tell: (reason: string) => void,
): { normals: Float32Array; original: ArrayLike<number> } {
  const input: ArrayLike<number> | null = mesh.normals;
  if (input === null || input.length !== mesh.positions.length) {
    if (input !== null)
      tell("The normals do not match the vertices. They are derived from the faces.");
    const derived: Float32Array = deriveGltfNormals(mesh, positions, tell);
    return { normals: derived, original: derived };
  }
  const normals: Float32Array = new Float32Array(input.length);
  let derived: Float32Array | null = null;
  let original: ArrayLike<number> = input;
  for (let i: number = 0; i < input.length; i += 3) {
    const x: number = input[i]!;
    const y: number = input[i + 1]!;
    const z: number = input[i + 2]!;
    const length: number = measureLength3(x, y, z);
    // Detect overflow or degeneracy of the normal vector length.
    if (length > 0 && length < Infinity) {
      normals[i] = x / length;
      normals[i + 1] = y / length;
      normals[i + 2] = z / length;
      continue;
    }
    if (derived === null) {
      tell("A normal has no finite direction. It is derived from the faces.");
      derived = deriveGltfNormals(mesh, positions, tell);
      original = Float64Array.from(input);
    }
    for (let axis: number = 0; axis < 3; ++axis) {
      normals[i + axis] = derived[i + axis]!;
      (original as Float64Array)[i + axis] = derived[i + axis]!;
    }
  }
  return { normals, original };
}
