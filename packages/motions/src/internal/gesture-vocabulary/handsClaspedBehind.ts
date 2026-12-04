import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_HANDS_CLASPED_BEHIND } from "./phrases/HUMAN_GESTURE_PHRASE_HANDS_CLASPED_BEHIND";

/*
 * Hands clasped behind: both palms meet behind the lower back and stay.
 */
export const handsClaspedBehind: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["handsClaspedBehind"]
> = AutoMovieMotionHumanActionRow.of(
  "handsClaspedBehind",
  armPhrase,
  HUMAN_GESTURE_PHRASE_HANDS_CLASPED_BEHIND,
);
