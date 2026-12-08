import type {
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** The fingers a press shapes, each with its tip. */
export const PRESS_FINGERS: readonly {
  digit: IAutoMovieMotionHumanGrip.Digit;
  tip: IAutoMovieMotionHumanHand.DigitSurface;
}[] = [
  { digit: "Thumb", tip: "thumbTip" },
  { digit: "Index", tip: "indexTip" },
  { digit: "Middle", tip: "middleTip" },
  { digit: "Ring", tip: "ringTip" },
  { digit: "Little", tip: "littleTip" },
];
