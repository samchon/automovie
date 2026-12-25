import type { IAutoMovieMesh } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { resolveSkinRepresentatives } from "./resolveSkinRepresentatives";

/**
 * Map each vertex to the first vertex that shares its point and its normal.
 *
 * A texture seam splits one point of a smooth surface into copies with the same
 * normal. Copies with other normals are an edge that the author made hard, and
 * stay apart. A mesh without normals is shaded copy by copy, so all of its
 * vertices stay apart.
 */
export function resolveSmoothVertices(
  mesh: Pick<IAutoMovieMesh, "positions" | "normals" | "physicalVertices">,
): Int32Array {
  const { normals }: typeof mesh = mesh;
  const count: number = mesh.positions.length / 3;
  if (normals === null)
    return Int32Array.from({ length: count }, (
    _,
    v,
  ): number => v);
  // The next vertex of the same point with yet another normal, or -1.
  const later: Int32Array = new Int32Array(count).fill(-1);
  return resolveSkinRepresentatives(mesh).map(
    (point: number, v: number): number => {
      let first: number = point;
      while (first !== v && !agrees(3 * first, 3 * v)) {
        if (later[first] === -1) later[first] = v;
        first = later[first]!;
      }
      return first;
    },
  );

  /** Whether two unit normals are one: their squared distance is twice what their product misses 1 by. */
  function agrees(a: number, b: number): boolean {
    const x: number = normals![a]! - normals![b]!;
    const y: number = normals![a + 1]! - normals![b + 1]!;
    const z: number = normals![a + 2]! - normals![b + 2]!;
    return x * x + y * y + z * z <= weldDistance(1);
  }
}
