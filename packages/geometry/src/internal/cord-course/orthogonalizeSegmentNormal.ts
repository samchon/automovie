import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

/**
 * Orthogonalize a reference normal against a segment direction (`from -> to`) via one
 * Gram-Schmidt step and return the resulting unit vector.
 */
export function orthogonalizeSegmentNormal(
  normal: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3 {
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.subtract(to, from),
  );
  return AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.addScaled(
      normal,
      along,
      -AutoMovieGeometryVector3.dot(normal, along),
    ),
  );
}
