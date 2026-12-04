import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_HANDS_TOGETHER_FRONT } from "./phrases/HUMAN_GESTURE_PHRASE_HANDS_TOGETHER_FRONT";

/*
 * Hands clasped in front: both palms meet before the abdomen and stay.
 */
export const handsTogetherFront: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["handsTogetherFront"]
> = AutoMovieMotionHumanActionRow.of(
  "handsTogetherFront",
  armPhrase,
  HUMAN_GESTURE_PHRASE_HANDS_TOGETHER_FRONT,
);
