import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineKinematicsJointRotation } from "../../../kinematics/AutoMovieEngineKinematicsJointRotation";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import { prepareAdmitPreparedAngles } from "./prepareAdmitPreparedAngles";

/** Read all three affine frames before composing the joint rotation. */
export function prepareAdmitPreparedJoint(
  convention: IPreparedJointConvention,
): (
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
) => IAutoMovieQuaternion {
  const admit: (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ) => void = prepareAdmitPreparedAngles(convention);
  const compose: AutoMovieEngineKinematicsJointRotation.IComposer =
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      convention.basis,
      convention.frame,
    );
  return (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieQuaternion => {
    admit(flexion, abduction, twist);
    return compose({ flexion, abduction, twist });
  };
}
