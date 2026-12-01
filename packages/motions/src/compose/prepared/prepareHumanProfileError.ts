import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionProfile,
} from "@automovie/interface";

import { readPreparedScalar } from "../../perform/internal/readPreparedScalar";
import { prepareHumanStateCurve } from "./prepareHumanStateCurve";

/*
 * How far the curve the evaluator reads through a plan's keys lies from the
 * plan at a second, in shares of a bound.
 */
export function prepareHumanProfileError(
  plan: IAutoMovieMotionProfile.IPlan,
  times: readonly number[],
  bound: number,
): (seconds: number) => number {
  const curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanStateCurve(
    plan,
    times,
  );
  return (seconds: number): number =>
    Math.abs(readPreparedScalar(curve, seconds) - plan.at(seconds).value) /
    bound;
}
