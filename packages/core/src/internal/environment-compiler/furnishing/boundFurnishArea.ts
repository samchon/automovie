import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IFurnishBox } from "./IFurnishBox";

/** The smallest rectangle along the axes about points of the floor plan. */
export function boundFurnishArea(
  points: readonly IAutoMoviePlanarPoint[],
): IFurnishBox {
  const x: number[] = points.map((point): number => point.x);
  const z: number[] = points.map((point): number => point.y);
  return {
    minX: Math.min(...x),
    maxX: Math.max(...x),
    minZ: Math.min(...z),
    maxZ: Math.max(...z),
  };
}
