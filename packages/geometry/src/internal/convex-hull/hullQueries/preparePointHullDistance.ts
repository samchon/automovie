import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { nestedCoordinateRounding } from "../../scalar-arithmetic/nestedCoordinateRounding";
import { segmentShare } from "../../segment-geometry/segmentShare";
import { horizontalDistance } from "../../vectors/vector3/horizontalDistance";

/**
 * Prepare a reader of a point's distance to a convex hull on the XZ plane.
 *
 * `0` inside, otherwise the distance to the nearest boundary. A one- or
 * two-vertex hull measures to its vertex or segment; an empty hull gives
 * `Infinity`. For a convex polygon of 3+ vertices, a single pass checks
 * edge orientation and evaluates segment distance only on facing edges
 * (`side < 0`), where the closest boundary point must lie.
 */
export function preparePointHullDistance(
  hull: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => number {
  const count: number = hull.length;
  if (count === 0) return (): number => Infinity;
  if (count === 1)
    return (point: IAutoMovieVector3): number =>
      horizontalDistance(point, hull[0]!);
  if (count === 2) {
    const ox: number = hull[0]!.x;
    const oz: number = hull[0]!.z;
    const dx: number = hull[1]!.x - ox;
    const dz: number = hull[1]!.z - oz;
    const lenSq: number = dx * dx + dz * dz;
    return (point: IAutoMovieVector3): number => {
      const px: number = point.x;
      const pz: number = point.z;
      const t: number = segmentShare((px - ox) * dx + (pz - oz) * dz, lenSq);
      return hypotBinary64(px - (ox + t * dx), pz - (oz + t * dz));
    };
  }
  const ox: Float64Array = new Float64Array(count);
  const oz: Float64Array = new Float64Array(count);
  const dx: Float64Array = new Float64Array(count);
  const dz: Float64Array = new Float64Array(count);
  const lenSq: Float64Array = new Float64Array(count);
  const size: Float64Array = new Float64Array(count);
  let reach: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const a: IAutoMovieVector3 = hull[i]!;
    const b: IAutoMovieVector3 = hull[(i + 1) % count]!;
    const ax: number = a.x;
    const az: number = a.z;
    const ex: number = b.x - ax;
    const ez: number = b.z - az;
    ox[i] = ax;
    oz[i] = az;
    dx[i] = ex;
    dz[i] = ez;
    lenSq[i] = ex * ex + ez * ez;
    size[i] = Math.abs(ex) + Math.abs(ez);
    reach = Math.max(reach, Math.abs(ax), Math.abs(az));
  }
  return (point: IAutoMovieVector3): number => {
    const px: number = point.x;
    const pz: number = point.z;
    const rounding: number =
      2 *
      nestedCoordinateRounding(
        Math.max(reach, Math.abs(px), Math.abs(pz)),
      );
    let inside: boolean = true;
    let bestSq: number = Infinity;
    let bestDist: number = Infinity;
    for (let i: number = 0; i < count; ++i) {
      const ex: number = dx[i]!;
      const ez: number = dz[i]!;
      const rx: number = px - ox[i]!;
      const rz: number = pz - oz[i]!;
      const side: number = ex * rz - ez * rx;
      if (side >= 0) continue;
      if (side < -rounding * size[i]!) inside = false;
      const t: number = segmentShare(rx * ex + rz * ez, lenSq[i]!);
      const vx: number = rx - t * ex;
      const vz: number = rz - t * ez;
      const dSq: number = vx * vx + vz * vz;
      // Squaring very large coordinates (> 1e154) can overflow dSq to Infinity.
      if (dSq < bestSq) {
        bestSq = dSq;
        bestDist = Math.sqrt(dSq);
      } else if (dSq === Infinity) {
        const d: number = hypotBinary64(vx, vz);
        if (d < bestDist) bestDist = d;
      }
    }
    return inside ? 0 : bestDist;
  };
}
