import type { IAutoMovieJointPose } from "@automovie/interface";

import type { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";
import type { ISolution } from "./ISolution";
import { prepareSolveProjection } from "./prepareSolveProjection";

/**
 * Prepare a bounded distal twist solve.
 */
export function distalTwistPrepareSolve(
  props: AutoMovieGeometryMotionDistalTwist.IBody,
): (request: AutoMovieGeometryMotionDistalTwist.IRequest) => IAutoMovieJointPose {
  const solve: (request: AutoMovieGeometryMotionDistalTwist.IRequest) => ISolution = prepareSolveProjection(
    props,
    false,
  );
  return (
    request: AutoMovieGeometryMotionDistalTwist.IRequest,
  ): IAutoMovieJointPose => solve(request).joint;
}
