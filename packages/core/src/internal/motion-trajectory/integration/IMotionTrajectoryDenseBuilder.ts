import type { IMotionTrajectoryDenseProps } from "./IMotionTrajectoryDenseProps";
import type { IMotionTrajectoryDenseResult } from "./IMotionTrajectoryDenseResult";

/**
 * The builder of one integration's dense steps.
 */
export interface IMotionTrajectoryDenseBuilder {
  /**
   * Build the step of one attempt.
   */
  (props: IMotionTrajectoryDenseProps): IMotionTrajectoryDenseResult | null;
}
