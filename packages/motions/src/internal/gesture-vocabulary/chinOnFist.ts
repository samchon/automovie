import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_CHIN_ON_FIST } from "./phrases/HUMAN_GESTURE_PHRASE_CHIN_ON_FIST";

/*
 * Chin in hand: the fist visits the chin and stays.
 */
export const chinOnFist: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["chinOnFist"]
> = AutoMovieMotionHumanActionRow.of(
  "chinOnFist",
  armPhrase,
  HUMAN_GESTURE_PHRASE_CHIN_ON_FIST,
);
