import type { EquineComfortIdleBounds } from "./EquineComfortIdleBounds";

/**
 * The point a unit draw places between seconds bounds.
 * @param bounds The lower and upper bound.
 * @param value The draw, in [0, 1).
 * @returns The bounded value.
 */
export function withinEquineComfortIdle(
  bounds: EquineComfortIdleBounds,
  value: number,
): number {
  return bounds[0] + (bounds[1] - bounds[0]) * value;
}
