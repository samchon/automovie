import type {
  IAutoMovieExpression,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionSample,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareInterpolateExpression } from "./prepareInterpolateExpression";
import { prepareInterpolatePose } from "./prepareInterpolatePose";

/** Bind a motion's adjacent sample intervals in ascending key order. */
export function prepareInterpolateKeys(
  motion: IAutoMovieMotion,
): (
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
  index: number,
) => (u: number) => IAutoMovieMotionSample {
  const interpolatePose: ReturnType<typeof prepareInterpolatePose> =
    prepareInterpolatePose(motion.skeleton);
  return (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
    index: number,
  ): ((u: number) => IAutoMovieMotionSample) => {
    const pose: (u: number) => IAutoMoviePose = interpolatePose(lo, hi, index);
    const expression: (u: number) => IAutoMovieExpression | null =
      prepareInterpolateExpression(lo.expression, hi.expression);
    return (u: number): IAutoMovieMotionSample => ({
      pose: pose(u),
      expression: expression(u),
    });
  };
}
