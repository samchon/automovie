import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_RUB_PALMS } from "./phrases/HUMAN_GESTURE_PHRASE_RUB_PALMS";

/*
 * Rubbing the hands: both palms together ahead of the chest, sliding up and
 * down.
 */
export const rubPalms: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["rubPalms"]
> = AutoMovieMotionHumanActionRow.of(
  "rubPalms",
  armPhrase,
  HUMAN_GESTURE_PHRASE_RUB_PALMS,
);
