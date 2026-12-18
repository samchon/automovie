import type {
  IAutoMoviePatternPoint,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { separation } from "../surface-pattern/separation";

/**
 * The gap between two convex areas of the plan, metres, along the edge normal
 * that parts them most. A negative one is how deep they overlap.
 *
 * @param left Corners of the one, in order.
 * @param right Corners of the other.
 */
export function measureEnvironmentGap(
  left: readonly IAutoMoviePlanarPoint[],
  right: readonly IAutoMoviePlanarPoint[],
): number {
  return separation(left.map(flatten), right.map(flatten));
}

function flatten({ x, y }: IAutoMoviePlanarPoint): IAutoMoviePatternPoint {
  return { u: x, v: y };
}
