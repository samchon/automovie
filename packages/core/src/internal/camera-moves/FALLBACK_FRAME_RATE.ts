import { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { DEFAULT_FRAME_RATE } from "../production-clock/DEFAULT_FRAME_RATE";

/**
 * Frame rate the moving paths are keyed at when the caller states no delivery
 * rate: the engine's default clock as an exact whole rate.
 */
export const FALLBACK_FRAME_RATE: IAutoMovieProductionFrameRate = {
  numerator: DEFAULT_FRAME_RATE,
  denominator: 1,
};
