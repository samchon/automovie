import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";

/**
 * A reader of the bend-plane normal around the reach axis, by the angle's cosine
 * and sine.
 */
export function prepareSweepNormal(
  reachAxis: IAutoMovieVector3,
  hinge: IAutoMovieVector3,
): (cosine: number, sine: number) => IAutoMovieVector3 {
  let primary: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    hinge,
    AutoMovieGeometryVector3.scale(
      reachAxis,
      AutoMovieGeometryVector3.dot(hinge, reachAxis),
    ),
  );
  if (AutoMovieGeometryVector3.length(primary) < 1e-6)
    primary = AutoMovieGeometryVector3.cross(reachAxis, { x: 0, y: -1, z: 0 });
  if (AutoMovieGeometryVector3.length(primary) < 1e-6)
    primary = AutoMovieGeometryVector3.cross(reachAxis, { x: 0, y: 0, z: 1 });
  const first: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(primary);
  const second: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.cross(reachAxis, first),
  );
  return (cosine: number, sine: number): IAutoMovieVector3 => ({
    x: first.x * cosine + second.x * sine,
    y: first.y * cosine + second.y * sine,
    z: first.z * cosine + second.z * sine,
  });
}
