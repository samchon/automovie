import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ICircleArc } from "./ICircleArc";

/**
 * Cubic that draws one of `4 * arcs` equal arcs of the unit circle.
 *
 * For an arc of t radians the handle 4/3 tan(t / 4) meets the circle at the
 * ends and at the middle. Then x² + y² - 1 = 16 S u² (1 - u)² (2u - 1)² with S =
 * sin⁶(t / 4) / cos²(t / 4), whose maximum is 4 S / 27, and the radius misses by
 * less than half of that.
 */
export function circleArc(arcs: number): ICircleArc {
  const quarter: number = Math.PI / (8 * arcs);
  const sine: number = AutoMovieGeometryMath.sin(quarter);
  const cosine: number = AutoMovieGeometryMath.cos(quarter);
  const cube: number = sine * sine * sine;
  return {
    handle: (4 * (sine / cosine)) / 3,
    miss: (2 * cube * cube) / (27 * cosine * cosine),
  };
}
