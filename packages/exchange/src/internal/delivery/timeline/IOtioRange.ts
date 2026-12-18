import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

/** A start on one frame grid and a duration on another, in whole frames. */
export interface IOtioRange {
  /** First frame on the item's own clock. */
  start: number;

  /** Rate of `start`. */
  startRate: IAutoMovieProductionFrameRate;

  /** Frames the range lasts. */
  duration: number;

  /** Rate of `duration`. */
  durationRate: IAutoMovieProductionFrameRate;
}
