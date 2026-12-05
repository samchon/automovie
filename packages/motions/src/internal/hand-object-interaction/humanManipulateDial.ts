import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { manipulateLaw } from "./manipulateLaw";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Dialling: the right forefinger on each key in turn; one key every 0.5 s at
 * novice skill to 0.15 s at elite (manipulate, Salthouse 1986) unless
 * the contacts give their times.
 */
export const humanManipulateDial: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["manipulate"]["dial"]
> = AutoMovieMotionHumanActionRow.of("dial", manipulateLaw, {
  hand: "right",
  digit: "index",
});
