import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";

/**
 * A reader of a clothoid or Bloss row's curvature rate per metre of ground at
 * a ground distance into it: constant on a clothoid, `Δκ / L · 6t(1 − t)` on
 * Bloss.
 */
export function prepareMotionTrajectoryCurvatureRate({
  rate,
  bloss,
}: IMotionTrajectoryPathCurve): (ground: number) => number {
  if (bloss === undefined) return (): number => rate;
  const { offset, full, change }: IMotionTrajectoryPathBloss = bloss;
  const factor: number = (change / full) * 6;
  return (ground: number): number => {
    const ratio: number = (offset + ground) / full;
    return factor * ratio * (1 - ratio);
  };
}
