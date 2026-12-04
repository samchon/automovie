import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_WIPE_ACROSS } from "./phrases/HUMAN_GESTURE_PHRASE_WIPE_ACROSS";

/*
 * Wiping a surface: the flat palm oscillates across the target.
 */
export const wipeAcross: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["wipeAcross"]
> = AutoMovieMotionHumanActionRow.of(
  "wipeAcross",
  armPhrase,
  HUMAN_GESTURE_PHRASE_WIPE_ACROSS,
);
