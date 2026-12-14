import type { IAutoMoviePatternPoint } from "@automovie/interface";

import type { IProjectionInterval } from "./IProjectionInterval";
import { project } from "./project";

/*
 * The gap between two convex pieces, measured along their own edge normals.
 *
 * A joint is read perpendicular to the edges it separates, which is exactly the
 * separating-axis measurement: the largest projection gap over both pieces'
 * edge normals. A negative result is a real overlap, because no axis separated
 * them.
 */
export function separation(
  left: readonly IAutoMoviePatternPoint[],
  right: readonly IAutoMoviePatternPoint[],
): number {
  let best: number = Number.NEGATIVE_INFINITY;
  for (const polygon of [left, right])
    for (let index: number = 0; index < polygon.length; ++index) {
      const from: IAutoMoviePatternPoint = polygon[index]!;
      const to: IAutoMoviePatternPoint = polygon[(index + 1) % polygon.length]!;
      const axis: IAutoMoviePatternPoint = {
        u: -(to.v - from.v),
        v: to.u - from.u,
      };
      const length: number = Math.sqrt(axis.u * axis.u + axis.v * axis.v);
      const normal: IAutoMoviePatternPoint = {
        u: axis.u / length,
        v: axis.v / length,
      };
      const a: IProjectionInterval = project(left, normal);
      const b: IProjectionInterval = project(right, normal);
      best = Math.max(best, Math.max(b.min - a.max, a.min - b.max));
    }
  return best;
}
