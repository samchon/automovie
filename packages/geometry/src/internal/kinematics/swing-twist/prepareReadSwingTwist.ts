import type {
  IAutoMovieJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistBasis,
  IAutoMovieSwingTwistRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareToClinicalAngle } from "../../joint-rom/prepareToClinicalAngle";
import { prepareSwingTwistProjection } from "../../rotation/prepareSwingTwistProjection";
import { normalize, rotateVector } from "../../rotation/quaternion";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { wrapDegrees } from "../../scalar-arithmetic/scalarArithmetic";
import { clamp } from "../../scalar-arithmetic/scalarArithmetic/clamp";
import { dot, normalize as normalizeVector3 } from "../../vectors/vector3";
import { IDENTITY_TWIST } from "./IDENTITY_TWIST";
import { prepareSwingTwistAzimuth } from "./prepareSwingTwistAzimuth";
import { swingTwistBasisOf } from "./swingTwistBasisOf";

export function prepareReadSwingTwist(
  joint: IAutoMovieJointRotationFrame,
): (q: IAutoMovieQuaternion) => IAutoMovieSwingTwistRange.IReading {
  const basis: IAutoMovieSwingTwistBasis.IBasis =
    joint.swing ?? swingTwistBasisOf(joint.axes);
  const azimuth: (direction: IAutoMovieVector3) => number =
    prepareSwingTwistAzimuth(basis);
  const clinical: (rig: number | null) => number | null =
    prepareToClinicalAngle(joint.frame?.twist);
  const component: (
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieQuaternion | null =
    prepareSwingTwistProjection(basis.u);
  return (q: IAutoMovieQuaternion): IAutoMovieSwingTwistRange.IReading => {
    const unit: IAutoMovieQuaternion = normalize(q);
    const direction: IAutoMovieVector3 = normalizeVector3(
      rotateVector(unit, basis.u),
    );
    // The twist alone (`swingTwist.twist`): the swing is read from the
    // direction, so its product is not formed.
    const twisted: IAutoMovieQuaternion = component(unit) ?? IDENTITY_TWIST;
    const rig: number =
      2 *
      Math.atan2(
        twisted.x * basis.u.x + twisted.y * basis.u.y + twisted.z * basis.u.z,
        twisted.w,
      ) *
      RAD2DEG;
    return {
      direction,
      swing:
        Math.acos(
          clamp(
            dot(direction, basis.u),
            -1,
            1,
          ),
        ) * RAD2DEG,
      azimuth: azimuth(direction),
      twist: wrapDegrees(
        clinical(wrapDegrees(rig))!,
      ),
    };
  };
}
