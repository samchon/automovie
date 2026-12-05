import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import type { IHumanTypingFinger } from "./IHumanTypingFinger";

/**
 * The finger that strikes a key.
 * Parameter key: One lower-case character printed on a US QWERTY key, or
 *   " " for the space bar.
 * Returns: The key's finger; undefined for a key the map has not.
 */
export function humanTypingFinger(key: string): IHumanTypingFinger | undefined {
  for (const [side, digit, home, keys] of COLUMNS)
    if (key.length === 1 && keys.includes(key)) return { side, digit, home };
  return undefined;
}

/** Each finger's columns, top row first, and its home key. */
const COLUMNS: readonly (readonly [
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
