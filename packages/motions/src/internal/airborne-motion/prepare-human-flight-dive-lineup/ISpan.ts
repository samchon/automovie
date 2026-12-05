import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** A posture span of the line-up that ends at a flight second. */
export interface ISpan {
  end: number;
  at(t: number): IAutoMovieMotionHumanPosture;
}
