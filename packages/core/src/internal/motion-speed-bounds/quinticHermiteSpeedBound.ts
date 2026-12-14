import { bezierSpeedBound } from "./bezierSpeedBound";
import { combineScaledCoordinates } from "./combineScaledCoordinates";

/**
 * An upper bound on a quintic Hermite segment's speed, through its six Bezier
 * control points from the end positions, velocities and accelerations.
 */
export function quinticHermiteSpeedBound(
  p0: readonly number[],
  v0: readonly number[],
  a0: readonly number[],
  p1: readonly number[],
  v1: readonly number[],
  a1: readonly number[],
  duration: number,
): number {
  const h: number = duration;
  return bezierSpeedBound(
    [
      p0,
      combineScaledCoordinates(p0, v0, h / 5),
      combineScaledCoordinates(
        combineScaledCoordinates(p0, v0, (2 * h) / 5),
        a0,
        (h * h) / 20,
      ),
      combineScaledCoordinates(
        combineScaledCoordinates(p1, v1, (-2 * h) / 5),
        a1,
        (h * h) / 20,
      ),
      combineScaledCoordinates(p1, v1, -h / 5),
      p1,
    ],
    duration,
  );
}
