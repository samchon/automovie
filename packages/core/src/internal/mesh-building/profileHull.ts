import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieProfilePoint,
  IAutoMovieVector3,
} from "@automovie/interface";

const prepareConvexHull2D = AutoMovieGeometryMath.prepareConvexHull2D;

/*
 * The profile's corners counter-clockwise, refused unless it is its own hull.
 */
export function profileHull(
  profile: readonly IAutoMovieProfilePoint[],
): IAutoMovieProfilePoint[] {
  const hull: IAutoMovieProfilePoint[] = prepareConvexHull2D()(
    profile.map(
      (point: IAutoMovieProfilePoint): IAutoMovieVector3 => ({
        x: point.x,
        y: 0,
        z: point.y,
      }),
    ),
  ).map(
    (point: IAutoMovieVector3): IAutoMovieProfilePoint => ({
      x: point.x,
      y: point.z,
    }),
  );
  if (hull.length < 3)
    throw new Error("profile needs at least three non-collinear points");
  if (hull.length !== profile.length)
    throw new Error("profile must be convex and contain no interior points");
  return hull;
}
