import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_RAISE_HAND_HIGH } from "./phrases/HUMAN_GESTURE_PHRASE_RAISE_HAND_HIGH";

/*
 * A raised hand: the open hand visits a place above the shoulder, palm
 * forward, and holds it.
 */
export const raiseHandHigh: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["raiseHandHigh"]
> = AutoMovieMotionHumanActionRow.of(
  "raiseHandHigh",
  armPhrase,
  HUMAN_GESTURE_PHRASE_RAISE_HAND_HIGH,
);
