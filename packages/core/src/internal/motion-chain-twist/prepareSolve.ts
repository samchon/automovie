import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieCoreMotionDistalTwist } from "../../motion/AutoMovieCoreMotionDistalTwist";
import type { ISolution } from "./ISolution";
import type { ISolve } from "./ISolve";

/** Prepare the same candidate law for both result shapes. */
export function prepareSolve(
  body: AutoMovieCoreMotionDistalTwist.IBody,
  paired: boolean,
): ISolve {
  if (paired)
    return AutoMovieCoreMotionDistalTwist.prepareWithProjection(body);
  const solve: (
    request: AutoMovieCoreMotionDistalTwist.IRequest,
  ) => IAutoMovieJointPose = AutoMovieCoreMotionDistalTwist.prepareSolve(
    body,
  );
  return (request: AutoMovieCoreMotionDistalTwist.IRequest): ISolution => ({
    joint: solve(request),
    projection: undefined,
  });
}
