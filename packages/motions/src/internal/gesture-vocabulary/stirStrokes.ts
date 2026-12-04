import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_STIR_STROKES } from "./phrases/HUMAN_GESTURE_PHRASE_STIR_STROKES";

/*
 * Stirring: the fist that holds the spoon circles out and in over the pot.
 */
export const stirStrokes: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["stirStrokes"]
> = AutoMovieMotionHumanActionRow.of(
  "stirStrokes",
  armPhrase,
  HUMAN_GESTURE_PHRASE_STIR_STROKES,
);
