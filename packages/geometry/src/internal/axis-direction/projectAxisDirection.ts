import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieAxisDirection } from "../../geometry/curve/IAutoMovieAxisDirection";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { AXIS_DIRECTION_MINIMUM_NORMAL } from "./AXIS_DIRECTION_MINIMUM_NORMAL";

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
  const magnitude: number = Math.max(...up.map(Math.abs));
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
  let normalNorm: number = huge ? 0 : Math.hypot(...vector);
  if (huge || normalNorm < AXIS_DIRECTION_MINIMUM_NORMAL) {
    if (magnitude > 0) {
      const scaled: AutoMovieVector3Tuple = up.map(
        (value: number): number => value / magnitude,
      ) as AutoMovieVector3Tuple;
      const scaledVector: AutoMovieVector3Tuple =
        AutoMovieGeometrySolidVector.sub(
          scaled,
          AutoMovieGeometrySolidVector.scale(
            tangent,
            AutoMovieGeometrySolidVector.dot(scaled, tangent),
          ),
        );
      const scaledNorm: number = Math.hypot(...scaledVector);

      // Scaling an enormous tangent component must not erase a representable raw normal.
      if (scaledNorm > 0 || normalNorm <= 0) {
        targetNorm = Math.hypot(...scaled);
        vector = scaledVector;
        normalNorm = scaledNorm;
      }
    }
  }
  return { vector, normalNorm, targetNorm };
}
