import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_RUB_ON } from "./phrases/HUMAN_GESTURE_PHRASE_RUB_ON";

/*
 * A rub: the palm oscillates across the target.
 */
export const rubOn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["rubOn"]
> = AutoMovieMotionHumanActionRow.of(
  "rubOn",
  armPhrase,
  HUMAN_GESTURE_PHRASE_RUB_ON,
);
