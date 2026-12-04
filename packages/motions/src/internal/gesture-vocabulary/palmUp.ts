import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_PALM_UP } from "./phrases/HUMAN_GESTURE_PHRASE_PALM_UP";

/*
 * Palms up: the open hand held out ahead at waist height, palm up.
 */
export const palmUp: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["palmUp"]
> = AutoMovieMotionHumanActionRow.of(
  "palmUp",
  armPhrase,
  HUMAN_GESTURE_PHRASE_PALM_UP,
);
