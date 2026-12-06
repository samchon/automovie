import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { prepareAxisAngle } from "../../rotation/quaternion/prepareAxisAngle";
import type { IJointComposer } from "./IJointComposer";
import { prepareComposeJointFactors } from "./prepareComposeJointFactors";
import { prepareReadRigJointAngle } from "./prepareReadRigJointAngle";

/**
 * Prepare a composer for changing clinical coordinates on the same admitted
 * basis and frame: the three axes' directions and lengths are read once, and
 * each call converts the coordinates and composes them in the basis's order.
 * Every result is a fresh quaternion.
 */
export function prepareJointToQuaternionOnBasis(
  basis: IAutoMovieJointAxes,
  frame?: IAutoMovieRestFrame,
): IJointComposer {
  const flexion: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle(
    basis.flexion,
  );
  const abduction: (angleDeg: number) => IAutoMovieQuaternion =
    prepareAxisAngle(basis.abduction);
  const twist: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle(
    basis.twist,
  );
  const rigFlexion: (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ) => number = prepareReadRigJointAngle("flexion", frame?.flexion);
  const rigAbduction: (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ) => number = prepareReadRigJointAngle("abduction", frame?.abduction);
  const rigTwist: (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ) => number = prepareReadRigJointAngle("twist", frame?.twist);
  const compose: (
    flexion: IAutoMovieQuaternion,
    abduction: IAutoMovieQuaternion,
    twist: IAutoMovieQuaternion,
  ) => IAutoMovieQuaternion = prepareComposeJointFactors(basis);
  return (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ): IAutoMovieQuaternion =>
    compose(
      flexion(rigFlexion(joint)),
      abduction(rigAbduction(joint)),
      twist(rigTwist(joint)),
    );
}
