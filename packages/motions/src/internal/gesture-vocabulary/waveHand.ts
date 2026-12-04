import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_WAVE_HAND } from "./phrases/HUMAN_GESTURE_PHRASE_WAVE_HAND";

/** Oscillate an open hand beside the head with the palm facing forward. */
export const waveHand: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["waveHand"]
> = AutoMovieMotionHumanActionRow.of(
  "waveHand",
  armPhrase,
  HUMAN_GESTURE_PHRASE_WAVE_HAND,
);
