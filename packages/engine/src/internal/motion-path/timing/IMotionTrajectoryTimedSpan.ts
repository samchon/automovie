import type { IMotionTrajectoryTimedEvaluation } from "./IMotionTrajectoryTimedEvaluation";
import type { IMotionTrajectoryTimedFacing } from "./IMotionTrajectoryTimedFacing";

/**
 * One interval between two samples: its seconds, its evaluator, the facings
 * it keeps where its root stands and at its first second, and whether a hold
 * lies beside it.
 */
export interface IMotionTrajectoryTimedSpan {
  start: number;
  end: number;
  still: boolean;
  evaluate: (u: number) => IMotionTrajectoryTimedEvaluation;
  stands: IMotionTrajectoryTimedFacing;
  arrives: IMotionTrajectoryTimedFacing;
  beside: boolean;
}
