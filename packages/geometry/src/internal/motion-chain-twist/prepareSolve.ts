import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";
import type { ISolution } from "./ISolution";
import type { ISolve } from "./ISolve";

/** Prepare the same candidate law for both result shapes. */
export function prepareSolve(
  body: AutoMovieGeometryMotionDistalTwist.IBody,
  paired: boolean,
): ISolve {
  if (paired)
    return AutoMovieGeometryMotionDistalTwist.prepareWithProjection(body);
  const solve: (
    request: AutoMovieGeometryMotionDistalTwist.IRequest,
  ) => IAutoMovieJointPose = AutoMovieGeometryMotionDistalTwist.prepareSolve(
    body,
  );
  return (request: AutoMovieGeometryMotionDistalTwist.IRequest): ISolution => ({
    joint: solve(request),
    projection: undefined,
  });
}
