import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/**
 * Each finger's columns of a US QWERTY keyboard in touch typing, top row first,
 * with the key it rests on (Feit, Weir and Oulasvirta 2016, CHI).
 */
export const HUMAN_TOUCH_TYPING_COLUMNS: readonly (readonly [
  side: AutoMovieHumanSide,
  digit: IAutoMovieMotionHumanHand.DigitSurface,
  home: string,
  keys: string,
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
