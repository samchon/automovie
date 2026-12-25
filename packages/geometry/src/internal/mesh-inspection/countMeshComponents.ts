import type { IAutoMovieMesh } from "@automovie/interface";

import { createDisjointSet } from "../disjoint-set/createDisjointSet";
import { findDisjointSet } from "../disjoint-set/findDisjointSet";
import { joinDisjointSet } from "../disjoint-set/joinDisjointSet";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";

/**
 * Count components of used triangle vertices under their exact index
 * identity. Coincident positions with different indices stay separate. Unused
 * vertices contribute no component, and an empty triangle population returns
 * zero. Coordinates, winding, area and physical-source aliases do not change
 * this index graph. The result certifies no surface manifoldness or anatomy.
 *
 * @param mesh Borrowed indexed or consecutive-triangle mesh; positions supply
 *   only the vertex count.
 * @returns Components containing at least one triangle, including degenerate
 *   triangles.
 * @throws The canonical triangleIndicesOf refusal for malformed xyz/index
 *   cardinality or out-of-range indices; coordinate finiteness is not needed
 *   for this graph.
 */
export function countMeshComponents(mesh: IAutoMovieMesh): number {
  const indices: ArrayLike<number> = triangleIndicesOf(mesh, "mesh components");
  const parent: number[] = createDisjointSet(mesh.positions.length / 3);
  for (let t: number = 0; t + 2 < indices.length; t += 3)
    for (let e: number = 0; e < 3; ++e)
      joinDisjointSet(parent, indices[t + e]!, indices[t + ((e + 1) % 3)]!);
  const components: Set<number> = new Set();
  for (let t: number = 0; t < indices.length; t += 3)
    components.add(findDisjointSet(parent, indices[t]!));
  return components.size;
}
