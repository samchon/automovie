import type {
  preparePhysicalJointRelativeRotation,
} from "../physical-joint-targets/preparePhysicalJointRelativeRotation";
import type {
  prepareProjectPhysicalJointRotation,
} from "../physical-joint-targets/prepareProjectPhysicalJointRotation";
import type {
  prepareSetPhysicalTargetJointRotation,
} from "../physical-joint-targets/prepareSetPhysicalTargetJointRotation";

export interface IWarmPhysicalSupportTargetsJoint {
  relative: ReturnType<
    typeof preparePhysicalJointRelativeRotation
  >;
  project: ReturnType<
    typeof prepareProjectPhysicalJointRotation
  >;
  set: ReturnType<
    typeof prepareSetPhysicalTargetJointRotation
  >;
}
