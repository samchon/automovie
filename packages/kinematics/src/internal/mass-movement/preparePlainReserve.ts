import type { ILevelPoint } from "./ILevelPoint";
import type { ILevelRegion } from "./ILevelRegion";
import { measureRegionReserve } from "./measureRegionReserve";

/**
 * A sign test for a fixed plane without a twisting load. Each side has a
 * unit normal, so moving by dx and dz can take at most |dx| + |dz| off the
 * reserve at the mean corner. Leave the rounding band and all misses to
 * the same distance measurement that reports the exact reserve.
 */
export function preparePlainReserve(
  region: ILevelRegion,
  near: number,
): (point: ILevelPoint, rounding?: () => number) => number {
  const { corners } = region;
  let x: number = 0;
  let z: number = 0;
  for (const point of corners) {
    x += point.x;
    z += point.z;
  }
  x /= corners.length;
  z /= corners.length;
  const centre = measureRegionReserve(region, { x, z }, near).reserve;
  const radius = centre - near;
  return (point, rounding) => {
    // The centre's actual reserve is already known from preparing the bound.
    if (point.x === x && point.z === z && centre >= 0) return centre;
    return Math.abs(point.x - x) + Math.abs(point.z - z) < radius
      ? 0
      : measureRegionReserve(region, point, rounding ?? near).reserve;
  };
}
