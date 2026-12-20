import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanLimbFrameUnit } from "./humanLimbFrameUnit";

/**
 * The part of u square to a unit normal, as a unit vector.
 */
export function humanLimbFrameOrthogonal(
  u: AutoMovieVector3Tuple,
  n: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return humanLimbFrameUnit(
    AutoMovieGeometrySolidVector.sub(
      u,
      AutoMovieGeometrySolidVector.scale(n, AutoMovieGeometrySolidVector.dot(u, n)),
    ),
  );
}
