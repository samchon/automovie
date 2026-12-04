import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import type { IHumanWalkBearing } from "./IHumanWalkBearing";

/** Native display curves baked from a single world-space foot path. */
export interface IHumanWalkFootTracks {
  position: IAutoMovieMotionHumanPreparedCurve;
  rotation: IAutoMovieMotionHumanPreparedCurve;
  angles: IAutoMovieMotionHumanPreparedCurve;
  bearing: readonly IHumanWalkBearing[];
}
