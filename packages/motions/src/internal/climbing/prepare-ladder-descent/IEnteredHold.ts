import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IEnteredHold {
  level: number;
  point: IAutoMovieVector3;
  support: IAutoMovieMotionHumanContactWindow.ISupport;
}
