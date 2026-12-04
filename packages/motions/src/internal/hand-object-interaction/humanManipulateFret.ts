import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { manipulate } from "../../handling/internal/manipulate";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Fretting a guitar: the left hand's digits on the fret sites, the fingering
 * keeping the hand still (Handrix's outcome, ElKoura and Singh 2003). The
 * chord or note times are the score's `at`, or the skill interval of
 * `manipulate` (0.5 s novice to 0.15 s elite, provisional for guitar);
 * playing guitar.
 */
export const humanManipulateFret: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["manipulate"]["fret"]
> = AutoMovieMotionHumanActionRow.of("fret", manipulate, { hand: "left" });
