import type { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";
import type { ISolution } from "./ISolution";
import { prepareSolveProjection } from "./prepareSolveProjection";

/**
 * Prepare the distal twist solve with the winning effector projection.
 */
export function distalTwistPrepareWithProjection(
  props: AutoMovieEngineMotionDistalTwist.IBody,
): (request: AutoMovieEngineMotionDistalTwist.IRequest) => AutoMovieEngineMotionDistalTwist.IResult {
  const solve: (request: AutoMovieEngineMotionDistalTwist.IRequest) => ISolution = prepareSolveProjection(
    props,
    true,
  );
  return (request: AutoMovieEngineMotionDistalTwist.IRequest): AutoMovieEngineMotionDistalTwist.IResult => {
    const result: ISolution = solve(request);
    return { joint: result.joint, projection: result.projection! };
  };
}
