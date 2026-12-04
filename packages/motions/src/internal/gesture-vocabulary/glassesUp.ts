import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_GLASSES_UP } from "./phrases/HUMAN_GESTURE_PHRASE_GLASSES_UP";

/*
 * Pushing up one's glasses: the forefinger's tip visits the bridge of the
 * nose.
 */
export const glassesUp: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["glassesUp"]
> = AutoMovieMotionHumanActionRow.of(
  "glassesUp",
  armPhrase,
  HUMAN_GESTURE_PHRASE_GLASSES_UP,
);
