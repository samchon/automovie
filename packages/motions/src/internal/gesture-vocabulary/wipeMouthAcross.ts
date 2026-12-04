import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_WIPE_MOUTH_ACROSS } from "./phrases/HUMAN_GESTURE_PHRASE_WIPE_MOUTH_ACROSS";

/*
 * Wiping the mouth: the back of the hand draws across the lips.
 */
export const wipeMouthAcross: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["wipeMouthAcross"]
> = AutoMovieMotionHumanActionRow.of(
  "wipeMouthAcross",
  armPhrase,
  HUMAN_GESTURE_PHRASE_WIPE_MOUTH_ACROSS,
);
