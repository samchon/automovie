import type { IAutoMovieMesh } from "@automovie/interface";

import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { createWindingVertexTable } from "../mesh-winding/createWindingVertexTable";

/** Admit even a part whose winding number will never be needed. */
export function contactIndices(
  mesh: IAutoMovieMesh,
  label: string,
): ArrayLike<number> {
  const indices: ArrayLike<number> = triangleIndicesOf(mesh, label);
  if (indices.length === 0) throw new Error(`${label} has no triangle`);
  createWindingVertexTable.checkedCapacity((indices.length / 3) * 4);
  return indices;
}
