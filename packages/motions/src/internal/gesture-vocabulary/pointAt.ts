import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_POINT_AT } from "./phrases/HUMAN_GESTURE_PHRASE_POINT_AT";

/*
 * A point: the forefinger's tip visits a place on the target's line, the hand
 * pointing.
 */
export const pointAt: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["pointAt"]
> = AutoMovieMotionHumanActionRow.of(
  "pointAt",
  armPhrase,
  HUMAN_GESTURE_PHRASE_POINT_AT,
);
