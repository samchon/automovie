import type { IAutoMovieAngleRange } from "@automovie/interface";

/** A bar's range about each clinical axis, degrees from rest; absent is free. */
export interface IQuadrupedJointRanges {
  /** Positive swings the far end of a hanging bar backward. */
  flexion?: IAutoMovieAngleRange;

  /** The turn square to flexion and to the bar. */
  abduction?: IAutoMovieAngleRange;

  /** The turn about the bar. */
  twist?: IAutoMovieAngleRange;
}
