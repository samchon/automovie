import type { PlanarPoint } from "./PlanarPoint";
import { planarCoordinate } from "./planarCoordinate";
import { planarSideOf } from "./planarSideOf";

/**
 * Classify a point left, right or on a directed line as 1, -1 or 0.
 *
 * The sign is exact for the coordinates that are given.
 *
 * @param rounding How far each coordinate may be off. A difference is then off by twice
 *   that, and the cross product by that times the two differences.
 */
export function planarSide(
  from: PlanarPoint, to: PlanarPoint, point: PlanarPoint, rounding: number = 0,
): -1 | 0 | 1 {
  return planarSideOf(
    planarCoordinate(from, 0), planarCoordinate(from, 1),
    planarCoordinate(to, 0), planarCoordinate(to, 1),
    planarCoordinate(point, 0), planarCoordinate(point, 1), rounding,
  );
}
