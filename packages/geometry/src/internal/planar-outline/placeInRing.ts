import type { PlanarPoint } from "./PlanarPoint";
import { classifyRayEdge } from "./classifyRayEdge";
import { planarCoordinate } from "./planarCoordinate";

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
  const from: PlanarPoint = ring[0]!;
  let fromX: number = planarCoordinate(from, 0);
  let fromY: number = planarCoordinate(from, 1);
  const firstX: number = fromX;
  const firstY: number = fromY;
  for (let index: number = 0; index < n; ++index) {
    const nextIdx: number = index + 1 === n ? 0 : index + 1;
    const to: PlanarPoint = nextIdx === 0 ? from : ring[nextIdx]!;
    const toX: number = nextIdx === 0 ? firstX : planarCoordinate(to, 0);
    const toY: number = nextIdx === 0 ? firstY : planarCoordinate(to, 1);
    const hit: number = classifyRayEdge(fromX, fromY, toX, toY, x, y, rounding);
    if (hit === 0) return 0;
    if (hit === 1) inside = !inside;
    fromX = toX;
    fromY = toY;
  }
  return inside ? 1 : -1;
}
