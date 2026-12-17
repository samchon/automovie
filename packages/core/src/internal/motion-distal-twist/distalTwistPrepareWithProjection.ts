import type { AutoMovieCoreMotionDistalTwist } from "../../motion/evaluation/AutoMovieCoreMotionDistalTwist";
import type { ISolution } from "./ISolution";
import { prepareSolveProjection } from "./prepareSolveProjection";

/**
 * Prepare the distal twist solve with the winning effector projection.
 */
export function distalTwistPrepareWithProjection(
  props: AutoMovieCoreMotionDistalTwist.IBody,
): (
  request: AutoMovieCoreMotionDistalTwist.IRequest,
) => AutoMovieCoreMotionDistalTwist.IResult {
  const solve: (request: AutoMovieCoreMotionDistalTwist.IRequest) => ISolution = prepareSolveProjection(
    props,
    true,
  );
  return (
    request: AutoMovieCoreMotionDistalTwist.IRequest,
  ): AutoMovieCoreMotionDistalTwist.IResult => {
    const result: ISolution = solve(request);
    const winning: AutoMovieCoreMotionDistalTwist.IProjection = result.projection!;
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
