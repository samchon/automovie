import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, dot, length, subtract } from "../vectors/vector3";
import type { ILineStop } from "./ILineStop";

/**
 * Closest point of the whole centreline to the centre of a sphere or the
 * infinite axis of a cylinder. Projection onto the cross section commutes
 * with interpolation along each straight edge, including either tail.
 */
export function roundDistance(
  body: ILineStop.IRound, points: readonly IAutoMovieVector3[],
): { distance: number; point: IAutoMovieVector3; radial: IAutoMovieVector3 } {
  const { axis, at } = body;
  let point: IAutoMovieVector3 = points[0]!;
  let radial: IAutoMovieVector3 = project(point);
  let least: number = dot(radial, radial);
  let start: IAutoMovieVector3 = radial;
  for (let i: number = 1; i < points.length; ++i) {
    const end: IAutoMovieVector3 = project(points[i]!);
    const step: IAutoMovieVector3 = subtract(end, start);
    const squared: number = dot(step, step);
    if (squared > 0) {
      const t: number = Math.max(0, Math.min(1, -dot(start, step) / squared));
      const near: IAutoMovieVector3 = addScaled(start, step, t);
      const value: number = dot(near, near);
      if (value < least) {
        radial = near;
        least = value;
        point =
          addScaled(points[i - 1]!, subtract(points[i]!, points[i - 1]!), t);
      }
    }
    start = end;
  }
  return { distance: length(radial), point, radial };

  function project(p: IAutoMovieVector3): IAutoMovieVector3 {
    const delta: IAutoMovieVector3 = subtract(p, at);
    return axis ? addScaled(delta, axis, -dot(delta, axis)) : delta;
  }
}
