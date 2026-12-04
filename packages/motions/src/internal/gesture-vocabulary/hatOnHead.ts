import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_HAT_ON_HEAD } from "./phrases/HUMAN_GESTURE_PHRASE_HAT_ON_HEAD";

/*
 * Putting on a hat: the hand that holds it visits the crown and stays a beat.
 */
export const hatOnHead: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["hatOnHead"]
> = AutoMovieMotionHumanActionRow.of(
  "hatOnHead",
  armPhrase,
  HUMAN_GESTURE_PHRASE_HAT_ON_HEAD,
);
