import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineKinematicsJointRotation } from "../AutoMovieEngineKinematicsJointRotation";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import { admitPreparedAngles } from "./admitPreparedAngles";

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
  return AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis(
    { flexion, abduction, twist },
    convention.basis,
    convention.frame,
  );
}
