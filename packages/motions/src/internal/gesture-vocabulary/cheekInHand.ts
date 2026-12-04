import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_CHEEK_IN_HAND } from "./phrases/HUMAN_GESTURE_PHRASE_CHEEK_IN_HAND";

/*
 * A hand to the cheek: the palm visits the cheek and stays a beat.
 */
export const cheekInHand: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["cheekInHand"]
> = AutoMovieMotionHumanActionRow.of(
  "cheekInHand",
  armPhrase,
  HUMAN_GESTURE_PHRASE_CHEEK_IN_HAND,
);
