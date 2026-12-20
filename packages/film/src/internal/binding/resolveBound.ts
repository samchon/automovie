import type {
  IAutoMovieCompilerMotion, IAutoMovieCompilerQueryContext, IAutoMovieCompilerSelection, IAutoMovieShotBound,
} from "@automovie/interface";

import type { IRatio } from "../edit-clock/IRatio";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameTime } from "../edit-clock/frameTime";
import { prepareFrameClock } from "../production-clock/prepareFrameClock";

export function resolveBound(
  motion: IAutoMovieCompilerMotion,
  performance: IAutoMovieCompilerSelection<"performance">,
  bound: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotBound>,
): IRatio | null {
  if (bound.type === "frame")
    return Number.isSafeInteger(bound.frame) && bound.frame >= 0 && prepareFrameClock(bound.rate)
      ? frameTime(bound.frame, bound.rate) : null;
  const time: number | null = bound.type === "second" ? bound.seconds : motion.instant(performance, bound).value;
  return time !== null && Number.isFinite(time) ? exactSeconds(time) : null;
}
