import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_HEAD_SCRATCH } from "./phrases/HUMAN_GESTURE_PHRASE_HEAD_SCRATCH";

/*
 * Scratching the head: the forefinger's tip oscillates on the crown.
 */
export const headScratch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["headScratch"]
> = AutoMovieMotionHumanActionRow.of(
  "headScratch",
  armPhrase,
  HUMAN_GESTURE_PHRASE_HEAD_SCRATCH,
);
