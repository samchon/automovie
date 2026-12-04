import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_HAIR_COMBING } from "./phrases/HUMAN_GESTURE_PHRASE_HAIR_COMBING";

/*
 * Combing: the hand that holds the comb draws it back over the crown.
 */
export const hairCombing: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["hairCombing"]
> = AutoMovieMotionHumanActionRow.of(
  "hairCombing",
  armPhrase,
  HUMAN_GESTURE_PHRASE_HAIR_COMBING,
);
