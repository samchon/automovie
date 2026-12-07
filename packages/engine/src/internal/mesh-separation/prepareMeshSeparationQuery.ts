import type { IAutoMovieMeshSeparationQuery } from "@automovie/interface";

import { validateTriangleIndices } from "../mesh-topology/validateTriangleIndices";
import { buildMeshSeparationQuery } from "./buildMeshSeparationQuery";

/**
 * Bind connectivity for successive resident snapshots.
 *
 * Each rebuild owns its coordinates and retains the source attachment seats.
 *
 * @see https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/geometry/bvh/BVH_model-inl.h#L594-L621
 */
export function prepareMeshSeparationQuery(
  vertexCount: number,
  indices: readonly number[],
  representation: "source" | "float32" = "source",
): (positions: readonly number[]) => IAutoMovieMeshSeparationQuery {
  if (!Number.isSafeInteger(vertexCount) || vertexCount < 0)
    throw new Error("Mesh separation needs a nonnegative vertex count.");
  const owned: number[] = indices.slice();
  validateTriangleIndices(owned, vertexCount, "Mesh separation");
  if (owned.length === 0)
    throw new Error("Mesh separation requires a nonempty resident surface.");
  return (positions: readonly number[]): IAutoMovieMeshSeparationQuery => {
    if (positions.length !== 3 * vertexCount)
      throw new Error("Mesh separation needs the bound number of positions.");
    return buildMeshSeparationQuery(positions, owned, representation);
  };
}
