import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_PRESS_ON } from "./phrases/HUMAN_GESTURE_PHRASE_PRESS_ON";

/*
 * A press: the palm visits the target and holds.
 */
export const pressOn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["pressOn"]
> = AutoMovieMotionHumanActionRow.of(
  "pressOn",
  armPhrase,
  HUMAN_GESTURE_PHRASE_PRESS_ON,
);
