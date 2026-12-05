import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { run } from "./run";

/**
 * A jog: the `jog` run (about 2.3 m/s, about 165 steps a minute); exercise,
 * an easy pace held for a long way
 * (IAutoMovieMotionHumanRun.IParams.pace).
 */
export const humanGaitJog: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["gait"]["jog"]
> = AutoMovieMotionHumanActionRow.of("jog", run, { pace: "jog" });
