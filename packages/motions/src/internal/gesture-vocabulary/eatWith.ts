import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_EAT_WITH } from "./phrases/HUMAN_GESTURE_PHRASE_EAT_WITH";

/*
 * Eating: the hand that holds a utensil brings the point it names (a fork's
 * `face`) to the mouth for a beat; the utensil is named as `held`.
 */
export const eatWith: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["eatWith"]
> = AutoMovieMotionHumanActionRow.of(
  "eatWith",
  armPhrase,
  HUMAN_GESTURE_PHRASE_EAT_WITH,
);
