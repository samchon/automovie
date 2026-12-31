import type { PlanarPoint } from "./PlanarPoint";
import { beyondPlanarPad } from "./beyondPlanarPad";
import { planarCoordinate } from "./planarCoordinate";
import { planarSideOf } from "./planarSideOf";

/**
 * Whether a point lies on a closed segment.
 *
 * @param rounding How far each coordinate may be off.
 */
export function pointOnSegment(
  point: PlanarPoint, from: PlanarPoint, to: PlanarPoint, rounding: number = 0,
): boolean {
  const ax: number = planarCoordinate(from, 0);
  const bx: number = planarCoordinate(to, 0);
  const px: number = planarCoordinate(point, 0);
  if (beyondPlanarPad(Math.min(ax, bx), px, rounding) || beyondPlanarPad(px, Math.max(ax, bx), rounding))
    return false;
  const ay: number = planarCoordinate(from, 1);
  const by: number = planarCoordinate(to, 1);
  const py: number = planarCoordinate(point, 1);
  if (beyondPlanarPad(Math.min(ay, by), py, rounding) || beyondPlanarPad(py, Math.max(ay, by), rounding))
    return false;
  return planarSideOf(ax, ay, bx, by, px, py, rounding) === 0;
}
