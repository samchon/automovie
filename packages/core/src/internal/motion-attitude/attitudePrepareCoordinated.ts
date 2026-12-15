import type { IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionAttitude } from "../../motion/evaluation/AutoMovieCoreMotionAttitude";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";

/**
 * Turns a body so the force along its up axis gives it its acceleration.
 */
export function attitudePrepareCoordinated(
  source: IAutoMovieVector3,
): (
  props: AutoMovieCoreMotionAttitude.ICoordinated,
) =>
  | IAutoMovieResult.ISuccess<AutoMovieCoreMotionAttitude.ICoordinatedResult, never>
  | IKernelRefusal<AutoMovieCoreMotionAttitude.CoordinatedRefusal> {
  const gravity: IAutoMovieVector3 = AutoMovieCoreVector3.copy(source);
  const weight: number = AutoMovieCoreVector3.length(gravity);
  const against: IAutoMovieVector3 | undefined =
    weight === 0 ? undefined : AutoMovieCoreVector3.scale(gravity, -1 / weight);
  return (
    props: AutoMovieCoreMotionAttitude.ICoordinated,
  ):
    | IAutoMovieResult.ISuccess<AutoMovieCoreMotionAttitude.ICoordinatedResult, never>
    | IKernelRefusal<AutoMovieCoreMotionAttitude.CoordinatedRefusal> => {
    const force: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      props.acceleration,
      gravity,
    );
    const size: number = AutoMovieCoreVector3.length(force);
    // A difference no larger than the rounding of its operands has no direction.
    if (
      !(
        size >
        Number.EPSILON *
          Math.max(weight, AutoMovieCoreVector3.length(props.acceleration))
      )
    )
      return refuseKernel(
        "freefall",
        "acceleration",
        size,
        "Keep the attitude before the fall: in free fall no force sets one.",
      );
    const up: IAutoMovieVector3 = AutoMovieCoreVector3.scale(force, 1 / size);
    const across: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
      up,
      AutoMovieCoreVector3.normalize(props.forward),
    );
    const sine: number = AutoMovieCoreVector3.length(across);
    if (sine <= Number.EPSILON)
      return refuseKernel(
        "forward",
        "forward",
        sine,
        "Give a nose direction off the carrying force's line.",
      );
    const left: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      across,
      1 / sine,
    );
    const nose: IAutoMovieVector3 = AutoMovieCoreVector3.cross(left, up);
    const upright: IAutoMovieVector3 = against ?? up;
    // The bank is read between the body's left and the level left, both square
    // to the nose: turning left lowers the body's left side.
    const level: IAutoMovieVector3 = AutoMovieCoreVector3.cross(upright, nose);
    return {
      success: true,
      value: {
        rotation: AutoMovieCoreMath.quaternionFromBasis(left, up, nose),
        tilt:
          Math.atan2(
            AutoMovieCoreVector3.length(
              AutoMovieCoreVector3.cross(upright, up),
            ),
            AutoMovieCoreVector3.dot(upright, up),
          ) / AutoMovieCoreQuaternion.DEG2RAD,
        bank:
          AutoMovieCoreVector3.length(level) > Number.EPSILON
            ? Math.atan2(
                AutoMovieCoreVector3.dot(up, level),
                AutoMovieCoreVector3.dot(left, level),
              ) / AutoMovieCoreQuaternion.DEG2RAD
            : 0,
        load: size / weight,
      },
    };
  };
}
