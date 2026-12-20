import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";

/**
 * A reader of the rate of a clothoid or Bloss row's curvature rate per metre
 * of ground: 0 on a clothoid, `Δκ / L² · 6(1 − 2t)` on Bloss.
 */
export function prepareMotionTrajectoryCurvatureSecond({
  bloss,
}: IMotionTrajectoryPathCurve): (ground: number) => number {
  if (bloss === undefined) return (): number => 0;
  const { offset, full, change }: IMotionTrajectoryPathBloss = bloss;
  const factor: number = (change / (full * full)) * 6;
  return (ground: number): number =>
    factor * (1 - 2 * ((offset + ground) / full));
}
