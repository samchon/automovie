import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

export interface ITypingTiming {
  duration: number;
  events: IAutoMovieMotionEvent[];
  interval: number;
  times: number[];
  use: IAutoMovieMotionHumanVariation.IUse;
}
