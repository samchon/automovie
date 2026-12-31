import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILevelPoint } from "./ILevelPoint";
import type { ILevelRegion } from "./ILevelRegion";
import type { IRegionReserve } from "./IRegionReserve";

/**
 * Measure the reserve of a place: the distance to the nearest side from inside, or minus
 * the distance to the nearest place of the region from outside.
 *
 * @param rounding Rounding of a place, metres. A place that is outside by less is on the
 *   border.
 */
export function measureRegionReserve(
  region: ILevelRegion,
  place: ILevelPoint,
  rounding: number | (() => number),
): IRegionReserve {
  const { sides } = region;
  let best: IRegionReserve = { reserve: Infinity, x: 1, z: 0, side: -1 };
  for (const [side, { x, z, most }] of sides.entries()) {
    const reserve: number = most - x * place.x - z * place.z;
    if (reserve < best.reserve) best = { reserve, x, z, side };
  }
  // A point already inside needs no bound on the load line's rounding.
  if (best.reserve >= 0) return { ...best, reserve: Math.max(0, best.reserve) };
  const near: number = typeof rounding === "number" ? rounding : rounding();
  if (best.reserve >= -near)
    return { ...best, reserve: Math.max(0, best.reserve) };

  // The nearest place is the one square to a side, if the region reaches it, or a corner.
  let away: number = Infinity;
  let nearest: IRegionReserve = best;
  const limiting = sides[best.side]!;
  for (const [side, { x, z, most }] of sides.entries()) {
    const distance: number = x * place.x + z * place.z - most;
    if (distance <= 0 || distance >= away) continue;
    const px: number = place.x - x * distance;
    const pz: number = place.z - z * distance;
    // Every foot must satisfy the most violated side. Test it first,
    // using exactly the same rounding allowance as for the other sides.
    if (limiting.x * px + limiting.z * pz > limiting.most + near) continue;
    let inside: boolean = true;
    for (const other of sides)
      if (other !== limiting && other.x * px + other.z * pz > other.most + near) {
        inside = false;
        break;
      }
    if (!inside) continue;
    away = distance;
    nearest = { reserve: -distance, x, z, side };
  }
  for (const corner of region.corners) {
    const x: number = place.x - corner.x;
    const z: number = place.z - corner.z;
    const distance: number = AutoMovieGeometryMath.hypot(x, z);
    if (distance >= away) continue;
    if (distance === 0) return { ...best, reserve: 0 };
    away = distance;
    nearest = { reserve: -distance, x: x / distance, z: z / distance, side: best.side };
  }
  return nearest;
}
