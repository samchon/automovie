import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieHullEdge, IAutoMovieVector3 } from "@automovie/interface";

/** Find the point over the hull of some supports that is nearest to one, seen from above. */
export function nearestSupport(points: readonly IAutoMovieVector3[], point: IAutoMovieVector3): IAutoMovieVector3 {
  const hull: readonly IAutoMovieVector3[] = Math3.prepareConvexHull2D()(points);
  if (!hull.length || Math3.preparePointInHull(hull)(point)) return point;
  const { start, end }: IAutoMovieHullEdge = Math3.prepareNearestHullEdge(hull)(point);
  return { ...Math3.prepareClosestPointOnSegmentXZ(start, end)(point), y: point.y };
}
