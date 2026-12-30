import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieAxisDirection } from "../../geometry/curve/IAutoMovieAxisDirection";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Project a direction off an admitted unit tangent in the ordinary
 * dot/subtract/hypot order, scaling the direction by its largest component
 * first when the projected norm is subnormal or the difference would overflow.
 */
export function projectAxisDirection(
  up: AutoMovieVector3Tuple,
  tangent: AutoMovieVector3Tuple,
  targetNorm: number,
): IAutoMovieAxisDirection.IProjection {
  // A component past a quarter of the largest double overflows the
  // projection's difference, so such a direction is scaled before it.
  const magnitude: number = Math.max(
    Math.abs(up[0]),
    Math.abs(up[1]),
    Math.abs(up[2]),
  );
  const huge: boolean = magnitude > Number.MAX_VALUE / 4;
  let vector: AutoMovieVector3Tuple = huge
    ? up
    : AutoMovieGeometrySolidVector.sub(
        up,
        AutoMovieGeometrySolidVector.scale(
          tangent,
          AutoMovieGeometrySolidVector.dot(up, tangent),
        ),
      );
  let normalNorm: number = huge
    ? 0
    : hypotBinary64(vector[0], vector[1], vector[2]);
  if (huge || normalNorm < MINIMUM_NORMAL_BINARY64) {
    if (magnitude > 0) {
      const scaled: AutoMovieVector3Tuple = [
        up[0] / magnitude,
        up[1] / magnitude,
        up[2] / magnitude,
      ];
      const scaledVector: AutoMovieVector3Tuple =
        AutoMovieGeometrySolidVector.sub(
          scaled,
          AutoMovieGeometrySolidVector.scale(
            tangent,
            AutoMovieGeometrySolidVector.dot(scaled, tangent),
          ),
        );
      const scaledNorm: number = hypotBinary64(
        scaledVector[0],
        scaledVector[1],
        scaledVector[2],
      );

      // Scaling an enormous tangent component must not erase a representable raw normal.
      if (scaledNorm > 0 || normalNorm <= 0) {
        targetNorm = hypotBinary64(scaled[0], scaled[1], scaled[2]);
        vector = scaledVector;
        normalNorm = scaledNorm;
      }
    }
  }
  return { vector, normalNorm, targetNorm };
}
