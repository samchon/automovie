import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRoute } from "./IRoute";

// OMPL 8aac764d src/ompl/base/spaces/src/DubinsStateSpace.cpp:792-836,
// swapping planar (X,Y) for (Z,X). The half-angle form avoids subtracting
// nearby cosines. The horizontal run is the projection of the 3D distance.
export function routePoint(
  leg: IRoute.ILeg,
  distance: number,
): IAutoMovieVector3 {
  const run: number = distance * Math.cos(leg.grade);
  const half: number = leg.curvature * run / 2;
  const chord: number = (leg.reverse ? -run : run) *
    (half === 0 ? 1 : Math.sin(half) / half);
  return {
    x: leg.origin.x + chord * Math.sin(leg.yaw + half),
    z: leg.origin.z + chord * Math.cos(leg.yaw + half),
    y: leg.origin.y + distance * Math.sin(leg.grade),
  };
}
