import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { planarCentroid } from "../planar-area/planarCentroid";

export function outlineCentroid(
  outline: readonly IAutoMoviePlanarPoint[],
): IAutoMoviePlanarPoint {
  const [x, y]: [number, number, number] = planarCentroid(
    outline,
    "x",
    "y",
  );
  return { x, y };
}
