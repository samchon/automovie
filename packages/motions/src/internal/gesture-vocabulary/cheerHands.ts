import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_CHEER_HANDS } from "./phrases/HUMAN_GESTURE_PHRASE_CHEER_HANDS";

/*
 * A cheer: both open hands visit places above and beside the head, palms
 * forward, for a beat.
 */
export const cheerHands: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["cheerHands"]
> = AutoMovieMotionHumanActionRow.of(
  "cheerHands",
  armPhrase,
  HUMAN_GESTURE_PHRASE_CHEER_HANDS,
);
