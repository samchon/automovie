import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { HUMAN_GAIT_TRUDGE } from "../../compose/locomotion/HUMAN_GAIT_TRUDGE";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { walk } from "./walk";

/*
 * The weary trudge: the walk with the trudge preset's pace, step and arm
 * swing fixed (`HUMAN_GAIT_TRUDGE`, `AutoMovieMotionHumanGait.TRUDGE`).
 */
export const humanGaitTrudge: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["gait"]["trudge"]
> = AutoMovieMotionHumanActionRow.of("trudge", walk, HUMAN_GAIT_TRUDGE);
