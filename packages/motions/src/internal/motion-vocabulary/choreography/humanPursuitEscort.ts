import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { HUMAN_GAIT_ESCORT } from "../../../compose/locomotion/HUMAN_GAIT_ESCORT";
import { approach } from "../../../everyday/internal/approach";
import { AutoMovieMotionHumanActionRow } from "../../../law/AutoMovieMotionHumanActionRow";

/*
 * Come to a person's left side at the personal distance, as an escort takes
 * station.
 */
export const humanPursuitEscort: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["pursuit"]["escort"]
> = AutoMovieMotionHumanActionRow.of("escort", approach, HUMAN_GAIT_ESCORT);
