import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_DRINK_FROM } from "./phrases/HUMAN_GESTURE_PHRASE_DRINK_FROM";

/*
 * Drinking: the hand that holds a vessel brings its lip to the mouth and
 * holds it there; the vessel is named as `held`.
 */
export const drinkFrom: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["drinkFrom"]
> = AutoMovieMotionHumanActionRow.of(
  "drinkFrom",
  armPhrase,
  HUMAN_GESTURE_PHRASE_DRINK_FROM,
);
