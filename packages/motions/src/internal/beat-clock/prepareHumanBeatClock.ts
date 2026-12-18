import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
  IAutoMovieResult,
} from "@automovie/interface";

import { compileHumanBeatClock } from "./compileHumanBeatClock";

/** Bind a standalone clock to one occurrence. */
export function prepareHumanBeatClock(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPhases.IBeats,
): IAutoMovieResult<IAutoMovieMotionHumanPhasesBeats, IAutoMovieMotionError, IAutoMovieMotionHumanPhasesBeats | null> {
  return compileHumanBeatClock(props)(context);
}
