import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { HUMAN_GAIT_SWAGGER } from "../../compose/locomotion/HUMAN_GAIT_SWAGGER";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { walk } from "./walk";

/*
 * The swagger: the walk with the swagger preset's pace, arm swing and elbows
 * fixed (`HUMAN_GAIT_SWAGGER`, `AutoMovieMotionHumanGait.SWAGGER`).
 */
export const humanGaitSwagger: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["gait"]["swagger"]
> = AutoMovieMotionHumanActionRow.of("swagger", walk, HUMAN_GAIT_SWAGGER);
