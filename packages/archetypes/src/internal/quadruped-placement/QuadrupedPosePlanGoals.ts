import type { QuadrupedPosePlanAxial } from "./QuadrupedPosePlanAxial";
import type { QuadrupedPosePlanGoal } from "./QuadrupedPosePlanGoal";

/**
 * The authored axial goals, each axial bar's own or none. The tail's goal is
 * its last caudal bar's: the whole turn to it is shared equally by the caudal
 * joints from the dock out, so the tail curls.
 */
export type QuadrupedPosePlanGoals = Readonly<Partial<Record<QuadrupedPosePlanAxial, QuadrupedPosePlanGoal>>>;
