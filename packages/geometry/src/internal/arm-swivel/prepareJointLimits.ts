import type {
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import type { IRomScan } from "../joint-rom/IRomScan";
import { ROM_TOLERANCE } from "../joint-rom/ROM_TOLERANCE";
import { prepareScanJointRom } from "../joint-rom/prepareScanJointRom";
import { prepareSwingTwistRange } from "../kinematics/swing-twist/prepareSwingTwistRange";
import type { IArmSwivelJoint } from "./IArmSwivelJoint";
import type { IArmSwivelLimit } from "./IArmSwivelLimit";

/**
 * Prepare the limits one joint exceeds past the tolerance, by the same scan
 * that the fit's own excess test uses, with the swing-twist range it reads.
 */
export function prepareJointLimits(joint: IArmSwivelJoint): {
  readonly range: IAutoMoviePreparedJointRotationFrame | undefined;
  readonly exceeded: (
    angles: Partial<IAutoMovieResolvedJointAngles>,
    rotation?: IAutoMovieQuaternion,
  ) => IArmSwivelLimit[];
} {
  const { bone, axes, frame, constraint } = joint;
  if (constraint === null)
    return { range: undefined, exceeded: (): IArmSwivelLimit[] => [] };
  // The joint's own axes, by which the pose is composed and clamped.
  const range: IAutoMoviePreparedJointRotationFrame | undefined =
    constraint.swingTwist
      ? prepareSwingTwistRange(bone, { axes, frame }, constraint)
      : undefined;
  const scan: IRomScan = prepareScanJointRom(bone, constraint, range);
  return {
    range,
    exceeded: (angles, rotation): IArmSwivelLimit[] => {
      const limits: IArmSwivelLimit[] = [];
      scan(
        {
          bone,
          flexion: angles.flexion ?? null,
          abduction: angles.abduction ?? null,
          twist: angles.twist ?? null,
        },
        (axis, actualDegrees, excessDegrees) => {
          if (excessDegrees > ROM_TOLERANCE)
            limits.push({ joint: bone, axis, actualDegrees, excessDegrees });
        },
        rotation,
      );
      return limits;
    },
  };
}
