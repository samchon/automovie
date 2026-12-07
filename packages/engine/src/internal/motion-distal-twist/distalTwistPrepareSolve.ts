import type { IAutoMovieJointPose } from "@automovie/interface";

import type { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";
import type { ISolution } from "./ISolution";
import { prepareSolveProjection } from "./prepareSolveProjection";

/**
 * Prepare a bounded distal twist solve.
 */
export function distalTwistPrepareSolve(
  props: AutoMovieEngineMotionDistalTwist.IBody,
): (request: AutoMovieEngineMotionDistalTwist.IRequest) => IAutoMovieJointPose {
  const solve: (request: AutoMovieEngineMotionDistalTwist.IRequest) => ISolution = prepareSolveProjection(
    props,
    false,
  );
  return (request: AutoMovieEngineMotionDistalTwist.IRequest): IAutoMovieJointPose => solve(
    request,
  ).joint;
}
