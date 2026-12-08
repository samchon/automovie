import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  closestSegmentDistanceSquared,
} from "../segment-geometry/closestSegmentDistanceSquared/closestSegmentDistanceSquared";
import { BUILT_ROUTE_CLEARANCE_SLACK } from "./BUILT_ROUTE_CLEARANCE_SLACK";
import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import type { IBuiltRouteFloorEdge } from "./IBuiltRouteFloorEdge";
import { allNearbyBuiltRouteFloorEdges } from "./allNearbyBuiltRouteFloorEdges";

/**
 * Can the disc slide from one clear plan point to another?
 */
export function isBuiltRouteFloorSweepClear(
  floor: IBuiltRouteFloor,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): boolean {
  const least: number = floor.radius * (1 - BUILT_ROUTE_CLEARANCE_SLACK);
  return allNearbyBuiltRouteFloorEdges(
    floor,
    a,
    b,
    (edge: IBuiltRouteFloorEdge): boolean =>
      closestSegmentDistanceSquared(a, b, edge.from, edge.to) >=
      least * least,
  );
}
