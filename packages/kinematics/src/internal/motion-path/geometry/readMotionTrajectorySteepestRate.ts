import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import { prepareMotionTrajectoryCurvatureRate } from "./prepareMotionTrajectoryCurvatureRate";

/**
 * A row's greatest curvature rate in magnitude, signed: a clothoid's
 * constant, or a Bloss row's at the share nearest the easement's middle.
 */
export function readMotionTrajectorySteepestRate(
  shape: IMotionTrajectoryPathCurve,
  run: number,
): number {
  const bloss: IMotionTrajectoryPathBloss | undefined = shape.bloss;
  if (bloss === undefined) return shape.rate;
  const middle: number = Math.min(
    run,
    Math.max(0, bloss.full / 2 - bloss.offset),
  );
  return prepareMotionTrajectoryCurvatureRate(shape)(middle);
}
