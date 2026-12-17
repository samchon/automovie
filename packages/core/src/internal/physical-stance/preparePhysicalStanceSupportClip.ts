import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { clipFloorPolygon } from "../planar-region/clipFloorPolygon";

export function preparePhysicalStanceSupportClip(): (
  polygon: readonly IAutoMovieVector3[],
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
) => IAutoMovieVector3[] {
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  return (
    polygon: readonly IAutoMovieVector3[],
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): IAutoMovieVector3[] => hullOf(clipFloorPolygon(polygon, point, normal));
}
