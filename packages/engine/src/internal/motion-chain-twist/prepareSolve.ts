import type { IAutoMovieJointPose } from "@automovie/interface";
import { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";

import type { ISolve } from "./ISolve";
import type { ISolution } from "./ISolution";

/** Prepare the same candidate law for both result shapes. */
export function prepareSolve(
  body: AutoMovieEngineMotionDistalTwist.IBody,
  paired: boolean,
): ISolve {
  if (paired)
    return AutoMovieEngineMotionDistalTwist.prepareWithProjection(body);
  const solve: (
    request: AutoMovieEngineMotionDistalTwist.IRequest,
  ) => IAutoMovieJointPose = AutoMovieEngineMotionDistalTwist.prepareSolve(
    body,
  );
  return (request: AutoMovieEngineMotionDistalTwist.IRequest): ISolution => ({
    joint: solve(request),
    projection: undefined,
  });
}
