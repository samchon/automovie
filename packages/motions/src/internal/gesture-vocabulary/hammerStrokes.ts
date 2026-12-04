import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_HAMMER_STROKES } from "./phrases/HUMAN_GESTURE_PHRASE_HAMMER_STROKES";

/*
 * Hammering: the fist that holds the hammer strikes down and back on the
 * target, up and down.
 */
export const hammerStrokes: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["hammerStrokes"]
> = AutoMovieMotionHumanActionRow.of(
  "hammerStrokes",
  armPhrase,
  HUMAN_GESTURE_PHRASE_HAMMER_STROKES,
);
