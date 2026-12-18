import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** The seat carrying the body from the action's first second to the release. */
export interface ISeatedLeapCarry {
  start: number;
  read: (t: number) => IAutoMovieMotionHumanPosture;
  support: IAutoMovieMotionHumanContactWindow.ISupport;
}
