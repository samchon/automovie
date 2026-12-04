import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_ARM_AT_SIDE } from "./phrases/HUMAN_GESTURE_PHRASE_ARM_AT_SIDE";

/*
 * An arm at rest at the side: the relaxed hand visits a place beside the
 * thigh, palm in, and stays.
 */
export const armAtSide: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["armAtSide"]
> = AutoMovieMotionHumanActionRow.of(
  "armAtSide",
  armPhrase,
  HUMAN_GESTURE_PHRASE_ARM_AT_SIDE,
);
