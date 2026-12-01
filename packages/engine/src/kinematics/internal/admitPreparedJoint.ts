import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineKinematicsJointRotation } from "../AutoMovieEngineKinematicsJointRotation";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import { prepareAdmitPreparedAngles } from "./admitPreparedAngles";

/*
 * Prepare one joint's admitted convention for the conversion of its clinical
 * coordinates. All three affine frames are checked before any rotation is
 * composed.
 */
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
  return (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieQuaternion => {
    admit(flexion, abduction, twist);
    return AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis(
      { flexion, abduction, twist },
      convention.basis,
      convention.frame,
    );
  };
}
