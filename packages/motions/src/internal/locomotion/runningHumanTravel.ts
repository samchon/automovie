import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGait,
} from "@automovie/interface";

/**
 * Whether a route's pace runs; any other pace walks.
 */
export function runningHumanTravel(
  pace: NonNullable<IAutoMovieMotionHumanBase.IRoute["pace"]>,
): pace is IAutoMovieMotionHumanGait.RunPace {
  return pace === "jog" || pace === "run" || pace === "sprint";
}
