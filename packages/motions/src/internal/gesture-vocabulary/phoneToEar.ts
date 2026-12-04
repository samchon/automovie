import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_PHONE_TO_EAR } from "./phrases/HUMAN_GESTURE_PHRASE_PHONE_TO_EAR";

/*
 * A phone to the ear: the hand that holds it visits the ear and stays.
 */
export const phoneToEar: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["phoneToEar"]
> = AutoMovieMotionHumanActionRow.of(
  "phoneToEar",
  armPhrase,
  HUMAN_GESTURE_PHRASE_PHONE_TO_EAR,
);
