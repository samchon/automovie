import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarCentroid } from "../planar-area/planarCentroid";

export function outlineCentroid(
  outline: readonly IAutoMovieVector2[],
): IAutoMovieVector2 {
  const [x, y]: [number, number, number] = planarCentroid(
    outline,
    "x",
    "y",
  );
  return { x, y };
}
