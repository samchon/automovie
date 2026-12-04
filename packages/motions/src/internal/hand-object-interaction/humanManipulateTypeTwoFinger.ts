import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { manipulate } from "../../handling/internal/manipulate";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Two-finger typing: a text on a keyboard, each key pressed by the forefinger
 * of the hand on its side, `typeText`'s act as a row of the keyed sequence.
 */
export const humanManipulateTypeTwoFinger: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["manipulate"]["typeTwoFinger"]
> = AutoMovieMotionHumanActionRow.of("typeTwoFinger", manipulate, {
  hand: "both",
  digit: "index",
});
