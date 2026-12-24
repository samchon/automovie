import type { PlanarPoint } from "./PlanarPoint";

/** The first or the second coordinate of a place in a plane. */
export function planarCoordinate(point: PlanarPoint, axis: 0 | 1): number {
  return "x" in point ? (axis === 0 ? point.x : point.y) : point[axis];
}
