import type { IBuiltRouteFloorEdge } from "./IBuiltRouteFloorEdge";

/**
 * Plan-coordinate order of two directed edges: start point, then end point.
 */
export function edgeBefore(
  a: IBuiltRouteFloorEdge,
  b: IBuiltRouteFloorEdge,
): boolean {
  return (
    (a.from.x - b.from.x ||
      a.from.z - b.from.z ||
      a.to.x - b.to.x ||
      a.to.z - b.to.z) < 0
  );
}
