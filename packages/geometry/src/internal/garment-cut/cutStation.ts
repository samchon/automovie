import type { IAutoMovieVector2 } from "@automovie/interface";

import { prepareCutStation } from "./prepareCutStation";

/** The one place at a way along a line. A caller with several places prepares the line. */
export function cutStation(
  points: readonly IAutoMovieVector2[],
  distance: number,
): IAutoMovieVector2 {
  return prepareCutStation(points)(distance);
}
