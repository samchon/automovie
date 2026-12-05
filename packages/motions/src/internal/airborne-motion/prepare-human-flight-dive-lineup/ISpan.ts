import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export interface ISpan {
  end: number;
  at(t: number): IAutoMovieMotionHumanPosture;
}
