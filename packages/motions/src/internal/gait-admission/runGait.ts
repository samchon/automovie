import type {
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { RUN_GAITS } from "./RUN_GAITS";

/**
 * A pace's running gait.
 */
export function runGait(
  pace: NonNullable<IAutoMovieMotionHumanRun.IParams["pace"]>,
): IAutoMovieMotionHumanWalkGait {
  return pace === "jog"
    ? RUN_GAITS.jog
    : pace === "sprint"
      ? RUN_GAITS.sprint
      : RUN_GAITS.run;
}
