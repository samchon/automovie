import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import type {
  ISolvePhysicalChainTargetAxis,
} from "./ISolvePhysicalChainTargetAxis";
import type {
  prepareProjectPhysicalJointRotation,
} from "./prepareProjectPhysicalJointRotation";
import type {
  prepareSetPhysicalTargetJointRotation,
} from "./prepareSetPhysicalTargetJointRotation";

export interface ISolvePhysicalChainTargetJoint {
  joint: IAutoMoviePhysicalJoint;
  project: ReturnType<
    typeof prepareProjectPhysicalJointRotation
  >;
  set: ReturnType<
    typeof prepareSetPhysicalTargetJointRotation
  >;
  axes: readonly ISolvePhysicalChainTargetAxis[];
}
