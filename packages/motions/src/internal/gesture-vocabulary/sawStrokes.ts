import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_SAW_STROKES } from "./phrases/HUMAN_GESTURE_PHRASE_SAW_STROKES";

/*
 * Sawing: the fist that holds the saw draws forward and back over the target.
 */
export const sawStrokes: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["sawStrokes"]
> = AutoMovieMotionHumanActionRow.of(
  "sawStrokes",
  armPhrase,
  HUMAN_GESTURE_PHRASE_SAW_STROKES,
);
