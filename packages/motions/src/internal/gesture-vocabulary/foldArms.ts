import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_FOLD_ARMS } from "./phrases/HUMAN_GESTURE_PHRASE_FOLD_ARMS";

/*
 * Folding the arms: each hand visits the far arm before the chest, the
 * forearms folded, and stays (the phrase that reaches
 * `HumanStance.armsCrossed`, which holds the rest itself).
 */
export const foldArms: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["foldArms"]
> = AutoMovieMotionHumanActionRow.of(
  "foldArms",
  armPhrase,
  HUMAN_GESTURE_PHRASE_FOLD_ARMS,
);
