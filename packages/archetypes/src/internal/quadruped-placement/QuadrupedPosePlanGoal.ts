import type { IQuadrupedPosePlanRotationGoal } from "./IQuadrupedPosePlanRotationGoal";
import type { IQuadrupedPosePlanDirectionGoal } from "./IQuadrupedPosePlanDirectionGoal";

/**
 * One world orientation or nonzero direction target for an axial bar.
 */
export type QuadrupedPosePlanGoal = IQuadrupedPosePlanRotationGoal | IQuadrupedPosePlanDirectionGoal;
