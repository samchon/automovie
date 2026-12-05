import type { QuadrupedPosePlanAxial } from "./QuadrupedPosePlanAxial";
import type { QuadrupedPosePlanGoal } from "./QuadrupedPosePlanGoal";

/**
 * The authored axial goals, each axial bar's own or none.
 */
export type QuadrupedPosePlanGoals = Readonly<Partial<Record<QuadrupedPosePlanAxial, QuadrupedPosePlanGoal>>>;
