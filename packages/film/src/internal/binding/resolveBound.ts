import type {
  IAutoMovieCompilerMotion, IAutoMovieCompilerQueryContext, IAutoMovieCompilerSelection, IAutoMovieShotBound,
} from "@automovie/interface";

import type { IRatio } from "../edit-clock/IRatio";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameTime } from "../edit-clock/frameTime";
import { prepareFrameClock } from "../production-clock/prepareFrameClock";

export function resolveBound(
  motion: Pick<IAutoMovieCompilerMotion, "instant">,
  performance: IAutoMovieCompilerSelection<"performance">,
  bound: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotBound>,
  reject: (errors: readonly IAutoMovieCompilerMotion.IFinding[]) => void,
): IRatio | null {
  if (bound.type === "frame")
    return Number.isSafeInteger(bound.frame) && bound.frame >= 0 && prepareFrameClock(bound.rate)
      ? frameTime(bound.frame, bound.rate) : null;
  if (bound.type === "second") return Number.isFinite(bound.seconds) && bound.seconds >= 0 ? exactSeconds(bound.seconds) : null;
  const result: ReturnType<typeof motion.instant> = motion.instant(performance, bound);
  if (!result.success) {
    reject(result.errors);
    return null;
  }
  return Number.isFinite(result.value) ? exactSeconds(result.value) : null;
}
