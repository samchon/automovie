import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_STROKE_DOWN } from "./phrases/HUMAN_GESTURE_PHRASE_STROKE_DOWN";

/*
 * A stroke: the palm draws down along the target.
 */
export const strokeDown: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["strokeDown"]
> = AutoMovieMotionHumanActionRow.of(
  "strokeDown",
  armPhrase,
  HUMAN_GESTURE_PHRASE_STROKE_DOWN,
);
