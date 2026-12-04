import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_HAND_IN_POCKET } from "./phrases/HUMAN_GESTURE_PHRASE_HAND_IN_POCKET";

/*
 * A hand in the pocket: the fingertips visit the front pocket and stay.
 */
export const handInPocket: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["handInPocket"]
> = AutoMovieMotionHumanActionRow.of(
  "handInPocket",
  armPhrase,
  HUMAN_GESTURE_PHRASE_HAND_IN_POCKET,
);
