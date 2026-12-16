import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/** Reach tier and shoulder-facing angle for a fixed grasp search. */
export interface IHumanGripPriority {
  openingMiss?: (wrist: IAutoMovieMotionHumanHand.IWrist) => number;
  reaches: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean;
  thetaStar: number | undefined;
}
