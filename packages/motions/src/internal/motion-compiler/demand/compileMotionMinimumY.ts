import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Project a cloud of local points onto the vertical axis of a materialized
 * placement. Preserve the full rotation's observable coordinate reads on
 * borrowed points. The remaining generated points need only the Y lane.
 */
export function compileMotionMinimumY(
  points: readonly IAutoMovieVector3[],
  borrowed: number,
): (rotation: IAutoMovieQuaternion, height: number) => number {
  return (rotation: IAutoMovieQuaternion, height: number): number => {
    let minimum: number = Infinity;
    for (let i: number = 0; i < points.length; ++i) {
      const y: number = i < borrowed
        ? AutoMovieCoreQuaternion.rotateVector(rotation, points[i]!).y
        : AutoMovieCoreQuaternion.rotateVectorY(rotation, points[i]!);
      minimum = Math.min(minimum, height + y);
    }
    return minimum;
  };
}
