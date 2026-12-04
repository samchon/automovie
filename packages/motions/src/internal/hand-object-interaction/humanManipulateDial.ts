import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { manipulate } from "../../handling/internal/manipulate";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Dialling: the right forefinger on each key in turn; one key every 0.5 s at
 * novice skill to 0.15 s at elite (manipulate, Salthouse 1986) unless
 * the contacts give their times.
 */
export const humanManipulateDial: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["manipulate"]["dial"]
> = AutoMovieMotionHumanActionRow.of("dial", manipulate, {
  hand: "right",
  digit: "index",
});
