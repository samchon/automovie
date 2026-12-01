import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";

/*
 * The rate of a clothoid or Bloss row's curvature rate per metre of ground:
 * 0 on a clothoid, `Δκ / L² · 6(1 − 2t)` on Bloss.
 */
export function readMotionTrajectoryCurvatureSecond(
  shape: IMotionTrajectoryPathCurve,
  ground: number,
): number {
  const bloss: IMotionTrajectoryPathBloss | undefined = shape.bloss;
  if (bloss === undefined) return 0;
  const share: number = (bloss.offset + ground) / bloss.full;
  return (bloss.change / (bloss.full * bloss.full)) * 6 * (1 - 2 * share);
}
