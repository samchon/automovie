import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";

/** Only the polygon extrema survive between different population bounds. */
export function prepareFootprintReach(
  polygon: IAutoMovieWorldSurface["polygon"],
): (lo: IAutoMovieGroundQueryPoint, hi: IAutoMovieGroundQueryPoint) => boolean {
  if (polygon.length === 0) return () => false;
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (const point of polygon) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minZ = Math.min(minZ, point.z);
    maxZ = Math.max(maxZ, point.z);
  }
  const reach: number = Math.max(
    Math.abs(minX), Math.abs(maxX), Math.abs(minZ), Math.abs(maxZ),
  );
  return (lo, hi): boolean => {
    const rim: number = weldDistance(Math.max(
      reach, Math.abs(lo.x), Math.abs(hi.x), Math.abs(lo.z), Math.abs(hi.z),
    ));
    // Reject a gap only when both the expanded box and the difference agree.
    return (hi.x >= minX - rim || minX - hi.x <= rim) &&
      (lo.x <= maxX + rim || lo.x - maxX <= rim) &&
      (hi.z >= minZ - rim || minZ - hi.z <= rim) &&
      (lo.z <= maxZ + rim || lo.z - maxZ <= rim);
  };
}
