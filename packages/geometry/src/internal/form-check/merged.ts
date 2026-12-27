import type { IAutoMovieMesh } from "@automovie/interface";

import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IFormPart } from "./IFormPart";

/*
 * Concatenate the placed parts for a shape measurement.
 */
export function merged(parts: readonly IFormPart[]): IAutoMovieMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { id, mesh } of parts) {
    const label: string = `form part "${id}"`;
    const base: number = positions.length / 3;
    for (const value of mesh.positions) positions.push(value);
    for (const index of triangleIndicesOf(mesh, label))
      indices.push(base + index);
  }
  return { positions, indices, normals: null, uvs: null, skin: null };
}
