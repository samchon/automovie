import type { IQuadrupedPosePlanDirectionGoal } from "./IQuadrupedPosePlanDirectionGoal";
import type { IQuadrupedPosePlanRotationGoal } from "./IQuadrupedPosePlanRotationGoal";

/**
 * One world orientation or nonzero direction target for an axial bar.
 */
export type QuadrupedPosePlanGoal = IQuadrupedPosePlanRotationGoal | IQuadrupedPosePlanDirectionGoal;
