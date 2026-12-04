import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_HAND_BEHIND_HEAD } from "./phrases/HUMAN_GESTURE_PHRASE_HAND_BEHIND_HEAD";

/*
 * A hand behind the head: the palm visits the back of the head and stays.
 */
export const handBehindHead: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["handBehindHead"]
> = AutoMovieMotionHumanActionRow.of(
  "handBehindHead",
  armPhrase,
  HUMAN_GESTURE_PHRASE_HAND_BEHIND_HEAD,
);
