import type { IAutoMovieQuaternion } from "@automovie/interface";

import { SCANNED_AXES } from "../joint-rom/SCANNED_AXES";
import { normalizeClinicalJointAxes } from "../kinematics/joint-axes/normalizeClinicalJointAxes";
import { prepareDecomposeJointRotationOnBasis } from "../kinematics/joint-rotation/prepareDecomposeJointRotationOnBasis";
import { prepareSwivelJointReading } from "../kinematics/swivel-readings/prepareSwivelJointReading";
import type { IArmSwivelJoint } from "./IArmSwivelJoint";
import type { ISweptJoint } from "./ISweptJoint";
import { prepareGateSwivelBreaks } from "./prepareGateSwivelBreaks";
import { prepareJointLimits } from "./prepareJointLimits";
import { readBoxSwivelBreaks } from "./readBoxSwivelBreaks";

/** Prepare a joint read over the turn from its bone-local rotation. */
export function prepareSweptJoint(
  joint: IArmSwivelJoint,
): (rotation: (swivel: number) => IAutoMovieQuaternion) => ISweptJoint {
  const { bone, constraint, frame } = joint;
  const { range, exceeded } = prepareJointLimits(joint);
  if (constraint === null)
    return (): ISweptJoint => ({
      bone,
      breaks: [],
      turning: () => [],
      read: () => [],
    });
  if (range !== undefined) {
    const breaks = prepareGateSwivelBreaks(constraint.swingTwist!, range);
    return (rotation): ISweptJoint => ({
      bone,
      ...breaks(rotation),
      read: (swivel) => exceeded({}, rotation(swivel)),
    });
  }
  const basis = normalizeClinicalJointAxes(joint.axes, "arm swivel axes");
  const reading = prepareSwivelJointReading(basis);
  const angles = prepareDecomposeJointRotationOnBasis(basis, frame, {
    bone,
    constraint,
  });
  return (rotation): ISweptJoint => ({
    bone,
    ...readBoxSwivelBreaks(constraint, frame, reading(rotation), SCANNED_AXES),
    read: (swivel) => {
      const local: IAutoMovieQuaternion = rotation(swivel);
      return exceeded(angles(local), local);
    },
  });
}
