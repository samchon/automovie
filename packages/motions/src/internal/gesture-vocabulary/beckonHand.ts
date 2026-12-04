import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_BECKON_HAND } from "./phrases/HUMAN_GESTURE_PHRASE_BECKON_HAND";

/*
 * A beckon: the open hand held out ahead, palm up, draws in toward the chest
 * and out again.
 */
export const beckonHand: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["beckonHand"]
> = AutoMovieMotionHumanActionRow.of(
  "beckonHand",
  armPhrase,
  HUMAN_GESTURE_PHRASE_BECKON_HAND,
);
