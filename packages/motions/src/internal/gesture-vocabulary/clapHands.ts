import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_CLAP_HANDS } from "./phrases/HUMAN_GESTURE_PHRASE_CLAP_HANDS";

/*
 * Clapping: both palms meet ahead of the chest and part, out and in.
 */
export const clapHands: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["clapHands"]
> = AutoMovieMotionHumanActionRow.of(
  "clapHands",
  armPhrase,
  HUMAN_GESTURE_PHRASE_CLAP_HANDS,
);
