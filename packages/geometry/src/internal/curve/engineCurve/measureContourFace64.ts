import { type AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieMeasureContourFace64 } from "../../../geometry/curve/IAutoMovieMeasureContourFace64";
import { triangleCrossLength64 } from "./triangleCrossLength64";

/**
 * Measure twice a contour face's area in square millimetres and, at the
 * coordinates that a mesh publishes, in square metres.
 *
 * Each value is zero exactly when its three corners are collinear.
 */
export function measureContourFace64(
  p: AutoMovieVector3Tuple,
  q: AutoMovieVector3Tuple,
  r: AutoMovieVector3Tuple,
): IAutoMovieMeasureContourFace64.IResult {
  const [px, py, pz] = p;
  const [qx, qy, qz] = q;
  const [rx, ry, rz] = r;
  return {
    millimetresSquared: triangleCrossLength64(px, py, pz, qx, qy, qz, rx, ry, rz),
    // Conversion can collapse distinct source points in the published mesh.
    metresSquared: triangleCrossLength64(
      px * 0.001, py * 0.001, pz * 0.001,
      qx * 0.001, qy * 0.001, qz * 0.001,
      rx * 0.001, ry * 0.001, rz * 0.001,
    ),
  };
}
