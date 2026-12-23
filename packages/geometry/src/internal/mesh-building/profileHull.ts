import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The profile's corners counter-clockwise, refused unless it is its own hull.
 */
export function profileHull(
  profile: readonly IAutoMovieVector2[],
): IAutoMovieVector2[] {
  const hull: IAutoMovieVector2[] = prepareConvexHull2D()(
    profile.map(
      (point: IAutoMovieVector2): IAutoMovieVector3 => ({
        x: point.x,
        y: 0,
        z: point.y,
      }),
    ),
  ).map(
    (point: IAutoMovieVector3): IAutoMovieVector2 => ({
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
