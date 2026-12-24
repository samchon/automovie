import type {
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerQueryContext,
  IAutoMovieResult,
  IAutoMovieShotBound,
  IAutoMovieShotFrame,
  IAutoMovieShotSecond,
} from "@automovie/interface";

import type { IRatio } from "../edit-clock/IRatio";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameTime } from "../edit-clock/frameTime";
import { prepareFrameClock } from "../production-clock/prepareFrameClock";

/**
 * The film second of an endpoint, or null when it names none.
 *
 * @param declared Finds what the movement of the scene declares: the instants
 *   and cues of a performance, or the moments of a staging.
 */
export function resolveBound(
  bound: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotBound>,
  declared: (
    bound: IDeclared,
  ) => IAutoMovieResult<number, IAutoMovieCompilerMotion.IFinding, null>,
  reject: (errors: readonly IAutoMovieCompilerMotion.IFinding[]) => void,
): IRatio | null {
  if (bound.type === "frame")
    return Number.isSafeInteger(bound.frame) && bound.frame >= 0 && prepareFrameClock(bound.rate)
      ? frameTime(bound.frame, bound.rate) : null;
  if (bound.type === "second")
    return bound.seconds >= 0 ? exactSeconds(bound.seconds) : null;
  const result: ReturnType<typeof declared> = declared(bound);
  if (!result.success) {
    reject(result.errors);
    return null;
  }
  return exactSeconds(result.value);
}

type IDeclared = IAutoMovieCompilerQueryContext.IData<
  Exclude<IAutoMovieShotBound, IAutoMovieShotFrame | IAutoMovieShotSecond>>;
