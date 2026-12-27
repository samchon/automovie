import type { PlanarPoint } from "./PlanarPoint";
import { planarCoordinate } from "./planarCoordinate";
import { planarSide } from "./planarSide";

/**
 * Whether a point lies on a closed segment.
 *
 * @param rounding How far each coordinate may be off.
 */
export function pointOnSegment(
  point: PlanarPoint, from: PlanarPoint, to: PlanarPoint, rounding: number = 0,
): boolean {
  for (const axis of [0, 1] as const) {
    const [a, b, at] = [
      planarCoordinate(from, axis),
      planarCoordinate(to, axis),
      planarCoordinate(point, axis),
    ];
    if (
      at < Math.min(a, b) - 2 * rounding ||
      at > Math.max(a, b) + 2 * rounding
    )
      return false;
  }
  return planarSide(from, to, point, rounding) === 0;
}
