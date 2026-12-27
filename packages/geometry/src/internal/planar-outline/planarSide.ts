import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";
import type { PlanarPoint } from "./PlanarPoint";
import { planarCoordinate } from "./planarCoordinate";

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
  const [ax, ay] = [planarCoordinate(from, 0), planarCoordinate(from, 1)];
  const [bx, by] = [planarCoordinate(to, 0), planarCoordinate(to, 1)];
  const [cx, cy] = [planarCoordinate(point, 0), planarCoordinate(point, 1)];
  if (rounding > 0) {
    const cross: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const spans: number = Math.abs(bx - ax) +
      Math.abs(by - ay) +
      Math.abs(cx - ax) +
      Math.abs(cy - ay);
    return Math.abs(cross) <= 2 * rounding * spans ? 0 : cross > 0 ? 1 : -1;
  }
  const side: number = orientSolidChart([ax, ay], [bx, by], [cx, cy]);
  return side > 0 ? 1 : side < 0 ? -1 : 0;
}
