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
    const winning: AutoMovieEngineMotionDistalTwist.IProjection = result.projection!;
    return {
      joint: result.joint,
      projection: {
        local: winning.local,
        joint: {
          bone: winning.joint.bone,
          flexion: winning.joint.flexion,
          abduction: winning.joint.abduction,
          twist: winning.joint.twist,
        },
        quaternion: {
          x: winning.quaternion.x,
          y: winning.quaternion.y,
          z: winning.quaternion.z,
          w: winning.quaternion.w,
        },
      },
      ...(result.lowerQuaternion === undefined
        ? {}
        : { lowerQuaternion: result.lowerQuaternion }),
    };
  };
}
