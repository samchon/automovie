import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import type { IBuiltRouteFloorEdge } from "./IBuiltRouteFloorEdge";
import type { IBuiltRouteFloorNearest } from "./IBuiltRouteFloorNearest";

/**
 * The nearest point of any ring edge to a plan point. Of equally near
 * edges the one with the lowest plan coordinates wins, so the answer does
 * not depend on ring or record order.
 */
export function readNearestBuiltRouteFloorEdge(floor: IBuiltRouteFloor, point: IAutoMovieVector3): IBuiltRouteFloorNearest {
  let best: IBuiltRouteFloorNearest = {
    point,
    edge: floor.edges[0]!,
    distance: Infinity,
  };
  for (const edge of floor.edges) {
    const candidate: IAutoMovieVector3 =
      edge.closest(point);
    const distance: number = Math.hypot(
      candidate.x - point.x,
      candidate.z - point.z,
    );
    if (
      distance < best.distance ||
      (distance === best.distance && edgeBefore(edge, best.edge))
    )
      best = { point: candidate, edge, distance };
  }
  return best;
}

/**
 * Plan-coordinate order of two directed edges: start point, then end point.
 */
function edgeBefore(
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
