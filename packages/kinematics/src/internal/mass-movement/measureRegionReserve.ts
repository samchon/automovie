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
  { sides, corners }: ILevelRegion,
  place: ILevelPoint,
  rounding: number | (() => number),
): IRegionReserve {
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
  for (const [side, { x, z, most }] of sides.entries()) {
    const distance: number = x * place.x + z * place.z - most;
    const below: ILevelPoint = {
      x: place.x - x * distance,
      z: place.z - z * distance,
    };
    if (
      distance <= 0 ||
      distance >= away ||
      sides.some((other) => other.x * below.x + other.z * below.z > other.most + near)
    )
      continue;
    away = distance;
    nearest = { reserve: -distance, x, z, side };
  }
  for (const corner of corners) {
    const [x, z]: readonly [number, number] = [
      place.x - corner.x,
      place.z - corner.z,
    ];
    const distance: number = Math.sqrt(x * x + z * z);
    if (distance >= away) continue;
    away = distance;
    nearest =
      { reserve: -distance, x: (place.x - corner.x) / distance, z: (place.z - corner.z) / distance, side: best.side };
  }
  return nearest;
}
