import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

export interface ISeatedLeapCarry {
  start: number;
  read: (t: number) => IAutoMovieMotionHumanPosture;
  support: IAutoMovieMotionHumanContactWindow.ISupport;
}
