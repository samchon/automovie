import { IAutoMovieProductionFrameRate } from "@automovie/interface";

/**
 * Frame rate the moving paths are keyed at when the caller states no delivery
 * rate: 24 frames per second, the theatrical sound-film rate.
 */
export const FALLBACK_FRAME_RATE: IAutoMovieProductionFrameRate = {
  numerator: 24,
  denominator: 1,
};
