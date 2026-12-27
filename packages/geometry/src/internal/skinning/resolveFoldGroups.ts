import type { IAutoMovieMesh } from "@automovie/interface";

import { countPhysicalSources } from "../mesh-topology/physicalMeshPartition/countPhysicalSources";
import { resolveMeshPhysicalVertices } from "../mesh-topology/physicalMeshPartition/resolveMeshPhysicalVertices";
import { weldPoints } from "../mesh-topology/weldPoints";

/**
 * Number a fold's rest points in first vertex order.
 *
 * Without a table only identical coordinates share a fold. With a table,
 * null entries use the ordinary mesh weld distance. A run used in order,
 * once per point, has no aliases or unknowns to compare by position.
 */
export function resolveFoldGroups(
  mesh: Pick<IAutoMovieMesh, "positions" | "physicalVertices">,
): Int32Array {
  const { positions, physicalVertices } = mesh;
  if (physicalVertices === undefined) return weldPoints(positions, 0);
  const count: number = positions.length / 3;
  if (
    physicalVertices !== null &&
    physicalVertices.sources.length === 1 &&
    physicalVertices.vertices.length === count &&
    (physicalVertices.sources[0]!.count ?? 1) === count
  ) {
    let i: number = 0;
    while (i < count && physicalVertices.vertices[i] === i) ++i;
    if (i === count) {
      countPhysicalSources(physicalVertices.sources);
      const groups: Int32Array = new Int32Array(count);
      for (let v: number = 0; v < count; ++v) groups[v] = v;
      return groups;
    }
  }
  return Int32Array.from(resolveMeshPhysicalVertices(mesh).vertices);
}
