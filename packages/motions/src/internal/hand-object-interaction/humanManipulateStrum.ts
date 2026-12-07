import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { manipulateLaw } from "./manipulateLaw";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Strumming or plucking: the right hand's digits across the string sites. The
 * strum times are the score's `at`, or the skill interval of `manipulate`
 * (0.5 s novice to 0.15 s elite, provisional for guitar); strumming a chord.
 */
export const humanManipulateStrum: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["manipulate"]["strum"]
> = AutoMovieMotionHumanActionRow.of("strum", manipulateLaw, {
  hand: "right",
});
