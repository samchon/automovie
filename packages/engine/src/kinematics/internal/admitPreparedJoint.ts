import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import { admitPreparedAngles } from "./admitPreparedAngles";
import { jointToQuaternionOnBasisKinematicsJointRotation } from "./jointToQuaternionOnBasisKinematicsJointRotation";

/*
 * Convert one joint's clinical coordinates on its admitted convention. All
 * three affine frames are checked before any rotation is composed.
 */
export function admitPreparedJoint(
  convention: IPreparedJointConvention,
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
): IAutoMovieQuaternion {
  admitPreparedAngles(convention, flexion, abduction, twist);
  return jointToQuaternionOnBasisKinematicsJointRotation.run(
    { flexion, abduction, twist },
    convention.basis,
    convention.frame,
  );
}
