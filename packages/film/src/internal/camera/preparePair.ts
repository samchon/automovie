import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieQuaternion,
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
  const unitPoints: boolean = points.every(({ x, y }): boolean =>
    x >= 0 && x <= 1 && y >= 0 && y <= 1);
  if (!unitPoints) return null;
  function ray({ x, y }: Readonly<IAutoMovieVector2>): IAutoMovieVector3 {
    return AutoMovieGeometryVector3.normalize({
      x: p.left + x * (p.right - p.left),
      y: p.top - y * (p.top - p.bottom),
      z: -p.near,
    });
  }
  const rays: IPairGate["rays"] = [ray(points[0]), ray(points[1])];
  const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
    rays[0],
    rays[1],
  );
  const normalLength: number = AutoMovieGeometryVector3.length(normal);
  const angle: number = AutoMovieGeometryMath.atan2(
    normalLength,
    AutoMovieGeometryVector3.dot(rays[0], rays[1]),
  );
  const openCross: boolean = normalLength > 0;
  const openAngle: boolean = openCross && angle > 0 && angle < Math.PI;
  const openTheta: boolean = theta > 0 && theta < 2 * (Math.PI - angle);
  if (!openAngle || !openTheta) return null;
  const sideSign: 1 | -1 = normal.y > 0 ? -1 : 1;
  const cosPhi: number = AutoMovieGeometryMath.cos(phi);
  const sinPhi: number = AutoMovieGeometryMath.sin(phi);
  const inner: number = Math.PI - angle - theta / 2;
  const cosInner: number = AutoMovieGeometryMath.cos(inner);
  const sinInner: number = AutoMovieGeometryMath.sin(inner);
  const radiusRatio: number =
    AutoMovieGeometryMath.sin(theta / 2) / AutoMovieGeometryMath.sin(angle);
  const n: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(normal);
  const inverseRayFrame: IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.inverse(
      AutoMovieGeometryMath.quaternionFromBasis(
        rays[0],
        AutoMovieGeometryVector3.cross(n, rays[0]),
        n,
      ),
    );
  return {
    rays,
    picture: { near: p.near, points: [{ ...points[0] }, { ...points[1] }] },
    angle,
    theta,
    phi,
    up,
    sideSign,
    cosPhi,
    sinPhi,
    cosInner,
    sinInner,
    radiusRatio,
    inverseRayFrame,
  };
}
