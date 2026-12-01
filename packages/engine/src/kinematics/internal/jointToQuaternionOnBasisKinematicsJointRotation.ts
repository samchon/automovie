import type {
  AutoMovieClinicalAxis,
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineRigAngle } from "../../rom/internal/AutoMovieEngineRigAngle";

/*
 * jointToQuaternion on a basis its caller already admitted and
 * normalized through normalizeJointAxes: the composition itself, with no
 * validation of the basis.
 *
 * A solver that composes hundreds of candidate joints through one basis
 * normalizes it once and calls this for each, as
 * `decomposeJointRotationOnBasis` serves the inverse. The axes, the declared
 * composition orders, the `null` rest and the frame map are
 * `jointToQuaternion`'s, which documents them and is this function behind one
 * normalization.
 *
 * A basis that is not orthonormal composes a quaternion that is not the joint's
 * rotation; nothing here detects it.
 * Parameter joint: Clinical angles in degrees; `null` axes are at rest.
 * Parameter basis: Orthonormal clinical axis basis, as `normalizeJointAxes` returns
 * it.
 * Parameter frame: Rest frame mapping clinical angles to rest-relative ones;
 * omitted, the angles are already rest-relative.
 */
export namespace jointToQuaternionOnBasisKinematicsJointRotation {
  /*
   * Compose clinical joint angles into a basis rotation quaternion.
   */
  export function run(
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
  ): IAutoMovieQuaternion {
    const qFlexion: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle(
        basis.flexion,
        readAngle(joint, "flexion", frame?.flexion),
      );
    const qAbduction: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle(
        basis.abduction,
        readAngle(joint, "abduction", frame?.abduction),
      );
    const qTwist: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle(
        basis.twist,
        readAngle(joint, "twist", frame?.twist),
      );
    return compose(basis, qFlexion, qAbduction, qTwist);
  }

  /*
   * Prepare a composer for changing clinical coordinates on the same admitted
   * basis and frame: the three axes' directions and lengths are read once, and
   * each call converts the coordinates and composes them as `run` does. Every
   * result is a fresh quaternion.
   */
  export function prepare(
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
  ): (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ) => IAutoMovieQuaternion {
    const flexion: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(basis.flexion);
    const abduction: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(basis.abduction);
    const twist: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(basis.twist);
    return (
      joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
    ): IAutoMovieQuaternion =>
      compose(
        basis,
        flexion(readAngle(joint, "flexion", frame?.flexion)),
        abduction(readAngle(joint, "abduction", frame?.abduction)),
        twist(readAngle(joint, "twist", frame?.twist)),
      );
  }
}

/*
 * Preserve null rest, angle admission and the caller's clinical frame map.
 */
function readAngle(
  joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  axis: AutoMovieClinicalAxis,
  frame: IAutoMovieAxisFrame | undefined,
): number {
  const value: number | null = joint[axis];

  return AutoMovieEngineRigAngle.toRigAngle(value, frame) ?? 0;
}

/*
 * Multiply the three axis factors in the basis's declared order.
 */
function compose(
  basis: IAutoMovieJointAxes,
  flexion: IAutoMovieQuaternion,
  abduction: IAutoMovieQuaternion,
  twist: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  if (basis.rotationOrder === "flexion-abduction-twist")
    return AutoMovieEngineQuaternion.multiply(
      flexion,
      AutoMovieEngineQuaternion.multiply(abduction, twist),
    );
  return basis.twistPlacement === "distal"
    ? AutoMovieEngineQuaternion.multiply(
        abduction,
        AutoMovieEngineQuaternion.multiply(flexion, twist),
      )
    : AutoMovieEngineQuaternion.multiply(
        twist,
        AutoMovieEngineQuaternion.multiply(abduction, flexion),
      );
}
