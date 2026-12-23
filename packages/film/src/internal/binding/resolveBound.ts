import type {
  IAutoMovieCompilerMotion, IAutoMovieCompilerQueryContext, IAutoMovieCompilerSelection, IAutoMovieShotBound,
} from "@automovie/interface";

import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";

import type { IRatio } from "../edit-clock/IRatio";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameTime } from "../edit-clock/frameTime";
import { prepareFrameClock } from "../production-clock/prepareFrameClock";

export function resolveBound(
  query: Pick<IAutoMovieCompilerMotion["query"], "instant">,
  performance: IAutoMovieCompilerSelection<"performance">,
  bound: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotBound>,
  reject: (errors: readonly IAutoMovieCompilerMotion.IFinding[]) => void,
): IRatio | null {
  if (bound.type === "frame")
    return Number.isSafeInteger(bound.frame) && bound.frame >= 0 && prepareFrameClock(bound.rate)
      ? frameTime(bound.frame, bound.rate) : null;
  if (bound.type === "second") return bound.seconds >= 0 ? exactSeconds(bound.seconds) : null;
  if (bound.type === "moment") {
    // @todo Find the moment among the instants of the compiled staging by its
    // path, its passes and its side. Shots of a staged scene begin and end there.
    reject(AutoMovieGeometryRefusalOperations.unwritten("film.bind of a moment", { bound }).errors);
    return null;
  }
  const result: ReturnType<typeof query.instant> = query.instant(performance, bound);
  if (!result.success) {
    reject(result.errors);
    return null;
  }
  return exactSeconds(result.value);
}
