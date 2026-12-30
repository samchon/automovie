import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IPlanEntry } from "./IPlanEntry";

export function preparePlanSearch(
  entries: IPlanEntry[],
  world: boolean = false,
): (
  x: number,
  z: number,
  take: (index: number) => boolean,
  ray?: boolean,
  padding?: number,
) => boolean {
  const root: IAutoMovieMeshQueryHierarchy<IPlanEntry> =
    buildMeshQueryHierarchy(entries);
  return (x, z, take, ray = false, padding = 0): boolean => {
    return visit(root);

    function misses({ low, high }: Pick<IPlanEntry, "low" | "high">): boolean {
      // A parent encloses each child's reach. World rings measure it from
      // the origin and include the probe, local rings from the box centre.
      const rim: number = ray ? padding : weldDistance(world
        ? Math.max(Math.abs(x), Math.abs(z), Math.abs(low[0]!), Math.abs(high[0]!),
            Math.abs(low[2]!), Math.abs(high[2]!))
        : Math.max(high[0]! / 2 - low[0]! / 2, high[2]! / 2 - low[2]! / 2));
      return (!ray && x < low[0]! - rim && low[0]! - x > rim) ||
        (x > high[0]! + rim && x - high[0]! > rim) ||
        (z < low[2]! - rim && low[2]! - z > rim) ||
        (z > high[2]! + rim && z - high[2]! > rim);
    }

    function visit(node: IAutoMovieMeshQueryHierarchy<IPlanEntry>): boolean {
      if (misses(node)) return false;
      if (node.type === "branch") return visit(node.left) || visit(node.right);
      for (const entry of node.triangles)
        if (!misses(entry) && take(entry.index)) return true;
      return false;
    }
  };
}
