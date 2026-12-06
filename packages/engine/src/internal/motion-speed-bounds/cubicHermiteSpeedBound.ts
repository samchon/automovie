import { bezierSpeedBound } from "./bezierSpeedBound";
import { combineScaledCoordinates } from "./combineScaledCoordinates";

/**
 * An upper bound on a cubic Hermite segment's speed, through its Bezier
 * control points `p0, p0 + h v0 / 3, p1 - h v1 / 3, p1`.
 */
export function cubicHermiteSpeedBound(
  p0: readonly number[],
  v0: readonly number[],
  p1: readonly number[],
  v1: readonly number[],
  duration: number,
): number {
  return bezierSpeedBound(
    [
      p0,
      combineScaledCoordinates(p0, v0, duration / 3),
      combineScaledCoordinates(p1, v1, -duration / 3),
      p1,
    ],
    duration,
  );
}
