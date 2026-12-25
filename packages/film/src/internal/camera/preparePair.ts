import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieShotPair,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPairGate } from "./IPairGate";

/**
 * Measure the angle under which the two picture points are seen.
 *
 * Null when the points leave the picture or coincide, or when `theta` leaves
 * the arc from the first region to the second, 0 to 2 (π − angle).
 */
export function preparePair(
  p: IAutoMovieFilmView.IProjection,
  goal: Pick<IAutoMovieShotPair, "theta" | "phi"> & {
    readonly points: readonly [Readonly<IAutoMovieVector2>, Readonly<IAutoMovieVector2>];
    readonly up: Readonly<IAutoMovieVector3>;
  },
): IPairGate | null {
  const { points, theta, phi, up } = goal;
  if (
    points.some(({ x, y }): boolean => !(x >= 0 && x <= 1 && y >= 0 && y <= 1))
  )
    return null;
  function ray({ x, y }: Readonly<IAutoMovieVector2>): IAutoMovieVector3 {
    return AutoMovieGeometryVector3.normalize({
      x: p.left + x * (p.right - p.left),
      y: p.top - y * (p.top - p.bottom),
      z: -p.near,
    });
  }
  const rays: IPairGate["rays"] = [ray(points[0]), ray(points[1])];
  const angle: number = AutoMovieGeometryMath.atan2(
    AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.cross(rays[0], rays[1]),
    ),
    AutoMovieGeometryVector3.dot(rays[0], rays[1]),
  );
  return angle > 0 && theta > 0 && theta < 2 * (Math.PI - angle)
    ? { rays, angle, theta, phi, up }
    : null;
}
