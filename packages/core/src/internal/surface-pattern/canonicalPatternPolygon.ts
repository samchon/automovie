import type {
  IAutoMoviePatternPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";

export function canonicalPatternPolygon(
  polygon: readonly IAutoMoviePatternPoint[],
  label: string,
): IAutoMoviePatternPoint[] {
  const hull: IAutoMoviePatternPoint[] = prepareConvexHull2D()(
    polygon.map(
      (point: IAutoMoviePatternPoint): IAutoMovieVector3 => ({
        x: point.u,
        y: 0,
        z: point.v,
      }),
    ),
  ).map(
    (point: IAutoMovieVector3): IAutoMoviePatternPoint => ({
      u: point.x,
      v: point.z,
    }),
  );
  if (hull.length < 3)
    throw new Error(`${label} needs at least three non-collinear points`);
  if (hull.length !== polygon.length)
    throw new Error(`${label} must be convex and contain no interior points`);
  return hull;
}
