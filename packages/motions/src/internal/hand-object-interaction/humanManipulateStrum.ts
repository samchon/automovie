import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { manipulate } from "../../handling/internal/manipulate";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Strumming or plucking: the right hand's digits across the string sites. The
 * strum times are the score's `at`, or the skill interval of `manipulate`
 * (0.5 s novice to 0.15 s elite, provisional for guitar); strumming a chord.
 */
export const humanManipulateStrum: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["manipulate"]["strum"]
> = AutoMovieMotionHumanActionRow.of("strum", manipulate, {
  hand: "right",
});
