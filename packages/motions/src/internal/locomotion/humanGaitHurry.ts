import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { HUMAN_GAIT_HURRY } from "../../compose/locomotion/HUMAN_GAIT_HURRY";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { walk } from "./walk";

/*
 * The hurry: the walk with the hurry preset's pace, step and arm swing fixed
 * (`HUMAN_GAIT_HURRY`, `AutoMovieMotionHumanGait.HURRY`).
 */
export const humanGaitHurry: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["gait"]["hurry"]
> = AutoMovieMotionHumanActionRow.of("hurry", walk, HUMAN_GAIT_HURRY);
