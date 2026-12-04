import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { armPhrase } from "../../everyday/internal/armPhrase";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GESTURE_PHRASE_PAT_ON } from "./phrases/HUMAN_GESTURE_PHRASE_PAT_ON";

/*
 * A pat: the flat palm bounces on the target, up and down.
 */
export const patOn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["upperPhrase"]["patOn"]
> = AutoMovieMotionHumanActionRow.of(
  "patOn",
  armPhrase,
  HUMAN_GESTURE_PHRASE_PAT_ON,
);
