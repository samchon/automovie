import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";

/**
 * Index a closed polyline by cumulative arc length.
 *
 * Throws a RangeError for a perimeter beyond binary64, which has no phases.
 */
export function curve(
  points: AutoMovieVector3Tuple[],
): IAutoMovieContourLoftCurves64.ICurve {
  const cumulative: number[] = [0];
  for (let i: number = 0; i < points.length; i++)
    cumulative.push(
      cumulative[i] +
        AutoMovieGeometrySolidVector.distance(
          points[i],
          points[(i + 1) % points.length],
        ),
    );
  const length: number = cumulative[cumulative.length - 1];
  // Finite points can still add up to an unrepresentable perimeter.
  if (length === Infinity)
    throw new RangeError("The contour perimeter is not representable");
  return { points, cumulative, length };
}
