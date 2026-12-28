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
  const n: number = ring.length;
  if (n === 0) return -1;
  const x: number = planarCoordinate(point, 0);
  const y: number = planarCoordinate(point, 1);
  let inside: boolean = false;
  let from: PlanarPoint = ring[0]!;
  let fromX: number = planarCoordinate(from, 0);
  let fromY: number = planarCoordinate(from, 1);
  const firstX: number = fromX;
  const firstY: number = fromY;
  for (let index: number = 0; index < n; ++index) {
    const nextIdx: number = index + 1 === n ? 0 : index + 1;
    const to: PlanarPoint = ring[nextIdx]!;
    const toX: number = nextIdx === 0 ? firstX : planarCoordinate(to, 0);
    const toY: number = nextIdx === 0 ? firstY : planarCoordinate(to, 1);
    if (pointOnSegment(point, from, to, rounding)) return 0;
    if (edgeCrossesRay(fromX, fromY, toX, toY, x, y)) inside = !inside;
    from = to;
    fromX = toX;
    fromY = toY;
  }
  return inside ? 1 : -1;
}
