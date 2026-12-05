import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { run } from "./run";

/**
 * A sprint: the `sprint` run (about 6.8 m/s, about 234 steps a minute); a
 * charge, chase or escape at full effort
 * (IAutoMovieMotionHumanRun.IParams.pace).
 */
export const humanGaitSprint: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["gait"]["sprint"]
> = AutoMovieMotionHumanActionRow.of("sprint", run, { pace: "sprint" });
