import type {
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** A digit surface, its digit and which of the digit's surfaces it is. */
export interface IDigitSurface {
  name: IAutoMovieMotionHumanHand.DigitSurface;
  digit: IAutoMovieMotionHumanGrip.Digit;
  surface: "tip" | "pad";
}
