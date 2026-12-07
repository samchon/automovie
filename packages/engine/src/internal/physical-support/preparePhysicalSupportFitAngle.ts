import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { inverse, multiply } from "../rotation/quaternion";
import type { PhysicalSupportFitAngle } from "./PhysicalSupportFitAngle";
import { preparePhysicalJointRelativeRotation } from "../physical-joint-targets/preparePhysicalJointRelativeRotation";

/** Prepare one joint's angle between two pose records. */
export function preparePhysicalSupportFitAngle(joint: IAutoMoviePhysicalJoint): PhysicalSupportFitAngle {
  const relative = preparePhysicalJointRelativeRotation(
    joint,
  );
  return (
    first: Readonly<Record<string, IAutoMovieRigidTransform>>,
    second: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ): number => {
    const difference: IAutoMovieRigidTransform["rotation"] =
    multiply(
      relative(first),
      inverse(relative(second)),
    );
    return (
    2 *
    Math.atan2(
      Math.hypot(difference.x, difference.y, difference.z),
      Math.abs(difference.w),
    )
  );
  };
}
