import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";

/**
 * A plan point raised to the surface's height there.
 */
export function liftBuiltRouteFloorPoint(
  floor: IBuiltRouteFloor,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: point.x,
    y: floor.ground(point.x, point.z),
    z: point.z,
  };
}
