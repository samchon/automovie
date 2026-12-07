import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

/**
 * Prepare the signed distance from a point to a torus's surface, negative
 * inside: `sqrt((rho - R)^2 + h^2) - r`, `rho` the point's distance from the
 * axis and `h` its height along it, the exact torus distance (Inigo Quilez,
 * "distance functions", `sdTorus`, MIT). A ball clears a rim where this
 * is at least its radius.
 */
export function ballisticPrepareTorusDistance(
  torus: AutoMovieEngineMotionBallistic.ITorus,
): (point: IAutoMovieVector3) => number {
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(torus.axis);
  return (point: IAutoMovieVector3): number => {
    const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      torus.centre,
    );
    const h: number = AutoMovieEngineVector3.dot(off, n);
    const rho: number = Math.hypot(
      off.x - n.x * h,
      off.y - n.y * h,
      off.z - n.z * h,
    );
    return Math.hypot(rho - torus.major, h) - torus.minor;
  };
}
