import type { IAutoMovieMesh } from "@automovie/interface";

import { validateTriangleIndices } from "./validateTriangleIndices";

/**
 * Read admitted triangle indices in mesh order.
 *
 * An unindexed mesh uses consecutive vertices. Indexed meshes keep their array
 * identity. Coordinate finiteness is checked by the consumer when needed.
 */
export function triangleIndicesOf(
  mesh: IAutoMovieMesh,
  label: string,
): number[] {
  if (mesh.positions.length % 3 !== 0)
    throw new Error(`${label} needs positions in whole xyz triples`);
  const vertices: number = mesh.positions.length / 3;
  const indices: number[] =
    mesh.indices ??
    Array.from(
      { length: vertices },
      (_: unknown, index: number): number => index,
    );
  validateTriangleIndices(indices, vertices, label);
  return indices;
}
