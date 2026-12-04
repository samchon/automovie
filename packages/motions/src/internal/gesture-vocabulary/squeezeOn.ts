import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_SQUEEZE_ON } from "./phrases/HUMAN_GESTURE_PHRASE_SQUEEZE_ON";

/*
 * A squeeze: the hand closes on the target and holds.
 */
export const squeezeOn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["squeezeOn"]
> = AutoMovieMotionHumanActionRow.of(
  "squeezeOn",
  armPhrase,
  HUMAN_GESTURE_PHRASE_SQUEEZE_ON,
);
