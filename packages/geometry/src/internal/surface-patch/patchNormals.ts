import { patchTriangleNormal } from "./patchTriangleNormal";
import { hypotBinary64 } from "../binary64/binary64Operations";

/** Unit vertex normals of a patch, each triangle weighted by its area. */
export function patchNormals(
  positions: readonly number[],
  triangles: readonly number[],
): Float64Array {
  const normals: Float64Array = new Float64Array(positions.length);
  for (let t: number = 0; t < triangles.length; t += 3) {
    const n = patchTriangleNormal(
      positions,
      triangles[t]!,
      triangles[t + 1]!,
      triangles[t + 2]!,
    );
    for (let k: number = 0; k < 3; ++k)
      for (let d: number = 0; d < 3; ++d)
        normals[3 * triangles[t + k]! + d]! += n[d]!;
  }
  for (let i: number = 0; i < normals.length; i += 3) {
    const length: number = hypotBinary64(
      normals[i]!,
      normals[i + 1]!,
      normals[i + 2]!,
    );
    if (length > 0)
      for (let d: number = 0; d < 3; ++d) normals[i + d]! /= length;
  }
  return normals;
}
