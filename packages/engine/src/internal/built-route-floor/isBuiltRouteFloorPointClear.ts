import type { IAutoMovieVector3 } from "@automovie/interface";

import { BUILT_ROUTE_CLEARANCE_SLACK } from "./BUILT_ROUTE_CLEARANCE_SLACK";
import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import type { IBuiltRouteFloorEdge } from "./IBuiltRouteFloorEdge";
import { allNearbyBuiltRouteFloorEdges } from "./allNearbyBuiltRouteFloorEdges";
import { holdsBuiltRouteFloorPoint } from "./holdsBuiltRouteFloorPoint";

/**
 * Can the disc stand at the plan point?
 */
export function isBuiltRouteFloorPointClear(floor: IBuiltRouteFloor, point: IAutoMovieVector3): boolean {
  if (!holdsBuiltRouteFloorPoint(floor, point)) return false;
  const least: number = floor.radius * (1 - BUILT_ROUTE_CLEARANCE_SLACK);
  return allNearbyBuiltRouteFloorEdges(floor, point, point, (edge: IBuiltRouteFloorEdge): boolean => {
    const near: IAutoMovieVector3 =
      edge.closest(point);
    return Math.hypot(near.x - point.x, near.z - point.z) >= least;
  });
}
