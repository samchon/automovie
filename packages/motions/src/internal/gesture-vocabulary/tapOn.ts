import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_TAP_ON } from "./phrases/HUMAN_GESTURE_PHRASE_TAP_ON";

/*
 * A tap: the fingertips visit the target with no hold.
 */
export const tapOn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["tapOn"]
> = AutoMovieMotionHumanActionRow.of(
  "tapOn",
  armPhrase,
  HUMAN_GESTURE_PHRASE_TAP_ON,
);
