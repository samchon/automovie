import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** Each finger's columns, top row first, and its home key. */
export const COLUMNS: readonly (readonly [
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand.DigitSurface,
  string,
  string,
])[] = [
  ["left", "littleTip", "a", "`1qaz"],
  ["left", "ringTip", "s", "2wsx"],
  ["left", "middleTip", "d", "3edc"],
  ["left", "indexTip", "f", "4rfv5tgb"],
  ["right", "indexTip", "j", "6yhn7ujm"],
  ["right", "middleTip", "k", "8ik,"],
  ["right", "ringTip", "l", "9ol."],
  ["right", "littleTip", ";", "0p;/-['=]\\"],
  ["right", "thumbTip", " ", " "],
];
