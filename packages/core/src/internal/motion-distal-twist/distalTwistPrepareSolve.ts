import type { IAutoMovieJointPose } from "@automovie/interface";

import type { AutoMovieCoreMotionDistalTwist } from "../../motion/evaluation/AutoMovieCoreMotionDistalTwist";
import type { ISolution } from "./ISolution";
import { prepareSolveProjection } from "./prepareSolveProjection";

/**
 * Prepare a bounded distal twist solve.
 */
export function distalTwistPrepareSolve(
  props: AutoMovieCoreMotionDistalTwist.IBody,
): (request: AutoMovieCoreMotionDistalTwist.IRequest) => IAutoMovieJointPose {
  const solve: (request: AutoMovieCoreMotionDistalTwist.IRequest) => ISolution = prepareSolveProjection(
    props,
    false,
  );
  return (request: AutoMovieCoreMotionDistalTwist.IRequest): IAutoMovieJointPose => solve(
    request,
  ).joint;
}
