import type { QuadrupedPosePlanAxial } from "./QuadrupedPosePlanAxial";
import type { QuadrupedPosePlanGoal } from "./QuadrupedPosePlanGoal";

/**
 * The axial goals a caller builds up before handing them on.
 */
export type QuadrupedPosePlanMutableGoals = { -readonly [K in QuadrupedPosePlanAxial]?: QuadrupedPosePlanGoal };
