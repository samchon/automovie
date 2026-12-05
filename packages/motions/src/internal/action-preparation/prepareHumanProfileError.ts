import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionProfile,
} from "@automovie/interface";

import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareHumanStateCurve } from "../prepared-tracks/prepareHumanStateCurve";

/**
 * How far the curve the evaluator reads through a plan's keys lies from the
 * plan at a second, in shares of a bound.
 */
export function prepareHumanProfileError(
  plan: IAutoMovieMotionProfile.IPlan,
  bound: number,
): (times: readonly number[]) => (t: number) => number {
  const curve: (
    times: readonly number[],
  ) => IAutoMovieMotionHumanPreparedCurve = prepareHumanStateCurve(plan);
  return (times: readonly number[]): ((t: number) => number) => {
    const read: (t: number) => number = prepareReadPreparedScalar(curve(times));
    return (t: number): number => Math.abs(read(t) - plan.at(t).value) / bound;
  };
}
