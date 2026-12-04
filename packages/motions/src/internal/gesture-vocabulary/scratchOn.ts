import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_SCRATCH_ON } from "./phrases/HUMAN_GESTURE_PHRASE_SCRATCH_ON";

/*
 * A scratch: the fingertips oscillate in short strokes on the target.
 */
export const scratchOn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["scratchOn"]
> = AutoMovieMotionHumanActionRow.of(
  "scratchOn",
  armPhrase,
  HUMAN_GESTURE_PHRASE_SCRATCH_ON,
);
