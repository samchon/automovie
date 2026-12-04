import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_TEETH_BRUSHING } from "./phrases/HUMAN_GESTURE_PHRASE_TEETH_BRUSHING";

/*
 * Brushing the teeth: the hand that holds the brush oscillates before the
 * mouth.
 */
export const teethBrushing: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["teethBrushing"]
> = AutoMovieMotionHumanActionRow.of(
  "teethBrushing",
  armPhrase,
  HUMAN_GESTURE_PHRASE_TEETH_BRUSHING,
);
