import { AutoMovieEngineMotionProfile } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionProfile,
} from "@automovie/interface";

import type { IHumanProfileSpan } from "./IHumanProfileSpan";
import { placeHumanKeys } from "./placeHumanKeys";
import { prepareHumanProfileError } from "./prepareHumanProfileError";
import { prepareHumanStateCurve } from "./prepareHumanStateCurve";

/*
 * A damped, pendulum, braked or other closed-form profile as a width-1 curve
 * over a window, keyed at its start and end and as closely as the evaluator's
 * read needs to stay within the bound.
 */
export function prepareHumanProfileCurve(
  span: IHumanProfileSpan,
): IAutoMovieMotionHumanPreparedCurve {
  const plan: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare(span.profile);
  return prepareHumanStateCurve(
    plan,
    placeHumanKeys({
      times: [span.from, plan.start, plan.end, span.to].filter(
        (time: number, i: number): boolean =>
          i === 0 || i === 3 || (span.from < time && time < span.to),
      ),
      error: (times: readonly number[]): ((seconds: number) => number) =>
        prepareHumanProfileError(plan, times, span.bound),
    }),
  );
}
