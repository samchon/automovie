import { edgeCrossesRay } from "../planar-intersection/edgeCrossesRay";
import type { PlanarPoint } from "./PlanarPoint";
import { planarCoordinate } from "./planarCoordinate";
import { pointOnSegment } from "./pointOnSegment";

/**
 * Place a point against a closed ring of either winding: 1 inside, 0 on the ring and -1
 * outside, by the even-odd rule.
 *
 * @param rounding How far each coordinate may be off, which widens the ring alone.
 */
export function placeInRing(
  point: PlanarPoint, ring: readonly PlanarPoint[], rounding: number = 0,
): -1 | 0 | 1 {
  const [x, y] = [planarCoordinate(point, 0), planarCoordinate(point, 1)];
  let inside: boolean = false;
  for (const [index, from] of ring.entries()) {
    const to: PlanarPoint = ring[(index + 1) % ring.length]!;
    if (pointOnSegment(point, from, to, rounding)) return 0;
    if (edgeCrossesRay(
      planarCoordinate(from, 0), planarCoordinate(from, 1), planarCoordinate(to, 0), planarCoordinate(to, 1), x, y,
    ))
      inside = !inside;
  }
  return inside ? 1 : -1;
}
