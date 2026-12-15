import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanActionRow } from "../../primitives/human/law/AutoMovieMotionHumanActionRow";
import { manipulateLaw } from "./manipulateLaw";

/**
 * Two-finger typing: a text on a keyboard, each key pressed by the forefinger
 * of the hand on its side, `typeText`'s act as a row of the keyed sequence.
 */
export const humanManipulateTypeTwoFinger: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["manipulate"]["typeTwoFinger"]
> = AutoMovieMotionHumanActionRow.of("typeTwoFinger", manipulateLaw, {
  hand: "both",
  digit: "index",
});
