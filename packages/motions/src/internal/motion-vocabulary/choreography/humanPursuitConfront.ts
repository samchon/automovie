import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { HUMAN_GAIT_CONFRONT } from "../../../compose/locomotion/HUMAN_GAIT_CONFRONT";
import { approach } from "../../../everyday/internal/approach";
import { AutoMovieMotionHumanActionRow } from "../../../law/AutoMovieMotionHumanActionRow";

/*
 * Step up face to face, as a confrontation begins.
 */
export const humanPursuitConfront: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["pursuit"]["confront"]
> = AutoMovieMotionHumanActionRow.of(
  "confront",
  approach,
  HUMAN_GAIT_CONFRONT,
);
