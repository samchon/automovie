import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { OBSERVATION_EPSILON } from "../built-space-observation/OBSERVATION_EPSILON";
import { planarCentroid } from "../planar-area/planarCentroid";

export function outlineCentroid(
  outline: readonly IAutoMoviePlanarPoint[],
): IAutoMoviePlanarPoint {
  const [x, y]: [number, number, number] = planarCentroid(
    outline,
    "x",
    "y",
    OBSERVATION_EPSILON,
  );
  return { x, y };
}
