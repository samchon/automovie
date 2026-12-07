import type {
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { gait } from "./run-gaits/gait";

/**
 * Each pace's running gait: Froude number and duty factor from the sources
 * above; swing lift (hip heights), shoulder swing (degrees) and trunk lean
 * (degrees) provisional.
 */
export const RUN_GAITS: Readonly<
  Record<
    NonNullable<IAutoMovieMotionHumanRun.IParams["pace"]>,
    IAutoMovieMotionHumanWalkGait
  >
> = {
  jog: gait(0.6, 0.4, 0.15, 25, 5),
  run: gait(1.3, 0.35, 0.25, 35, 8),
  sprint: gait(5, 0.25, 0.35, 50, 12),
};
