import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_HOLD_ON } from "./phrases/HUMAN_GESTURE_PHRASE_HOLD_ON";

/*
 * A hold: the relaxed palm rests on the target and stays.
 */
export const holdOn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["holdOn"]
> = AutoMovieMotionHumanActionRow.of(
  "holdOn",
  armPhrase,
  HUMAN_GESTURE_PHRASE_HOLD_ON,
);
