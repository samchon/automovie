import type { IContext as IHumanArmTrajectoryModelContext } from "./IContext";

/**
 * The chart and coordinate ranges needed to project one arm.
 */
export type RangeContext = Pick<IHumanArmTrajectoryModelContext, "rest" | "back" | "free" | "bounds">;
