import type {
  IAutoMovieAngleRange,
  IAutoMovieModelJointLimit,
} from "@automovie/interface";

/**
 * A bar's range about each clinical axis: degrees from rest, or a limit the
 * compiler reads against the rest bars; absent is free.
 */
export interface IQuadrupedJointRanges {
  /** Positive swings the far end of a hanging bar backward. */
  flexion?: IAutoMovieAngleRange | IAutoMovieModelJointLimit;

  /** The turn square to flexion and to the bar. */
  abduction?: IAutoMovieAngleRange;

  /** The turn about the bar. */
  twist?: IAutoMovieAngleRange;
}
