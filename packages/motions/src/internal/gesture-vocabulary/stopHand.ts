import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_STOP_HAND } from "./phrases/HUMAN_GESTURE_PHRASE_STOP_HAND";

/*
 * A stop sign: the open hand held out ahead at shoulder height, palm forward.
 */
export const stopHand: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["stopHand"]
> = AutoMovieMotionHumanActionRow.of(
  "stopHand",
  armPhrase,
  HUMAN_GESTURE_PHRASE_STOP_HAND,
);
