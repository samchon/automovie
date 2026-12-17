import type { IAutoMovieVector3 } from "@automovie/interface";

import { planarCentroid } from "../planar-area/planarCentroid";

export function centroidPhysicalStanceSupport(
  polygon: readonly IAutoMovieVector3[],
  floor: number,
): IAutoMovieVector3 {
  if (polygon.length === 0) return { x: 0, y: floor, z: 0 };
  const [x, z]: [number, number, number] = planarCentroid(
    polygon,
    "x",
    "z",
    1e-12,
  );
  return { x, y: floor, z };
}
