import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";

/*
 * A clothoid or Bloss row's curvature rate per metre of ground at a ground
 * distance into it: constant on a clothoid, `Δκ / L · 6t(1 − t)` on Bloss.
 */
export function readMotionTrajectoryCurvatureRate(
  shape: IMotionTrajectoryPathCurve,
  ground: number,
): number {
  const bloss: IMotionTrajectoryPathBloss | undefined = shape.bloss;
  if (bloss === undefined) return shape.rate;
  const share: number = (bloss.offset + ground) / bloss.full;
  return (bloss.change / bloss.full) * 6 * share * (1 - share);
}
