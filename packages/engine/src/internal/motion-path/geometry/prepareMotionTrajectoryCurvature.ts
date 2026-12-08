import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import { blossCurvatureShare } from "./blossCurvatureShare";

/**
 * A reader of a clothoid or Bloss row's curvature at a ground distance into
 * it, one over metres.
 */
export function prepareMotionTrajectoryCurvature({
  start,
  rate,
  bloss,
}: IMotionTrajectoryPathCurve): (ground: number) => number {
  if (bloss === undefined)
    return (ground: number): number => start + rate * ground;
  const { offset, full, change }: IMotionTrajectoryPathBloss = bloss;
  const before: number = blossCurvatureShare(offset / full);
  return (ground: number): number =>
    start + change * (blossCurvatureShare((offset + ground) / full) - before);
}
