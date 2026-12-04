import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_HAND_ON_HIP } from "./phrases/HUMAN_GESTURE_PHRASE_HAND_ON_HIP";

/*
 * Hand on the hip: the palm visits the near hip and stays.
 */
export const handOnHip: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["handOnHip"]
> = AutoMovieMotionHumanActionRow.of(
  "handOnHip",
  armPhrase,
  HUMAN_GESTURE_PHRASE_HAND_ON_HIP,
);
