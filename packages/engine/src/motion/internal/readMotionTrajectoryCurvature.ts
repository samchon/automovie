import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import { blossCurvatureShare } from "./blossCurvatureShare";

/*
 * A clothoid or Bloss row's curvature at a ground distance into it, one over
 * metres.
 */
export function readMotionTrajectoryCurvature(
  shape: IMotionTrajectoryPathCurve,
  ground: number,
): number {
  const bloss: IMotionTrajectoryPathBloss | undefined = shape.bloss;
  if (bloss === undefined) return shape.start + shape.rate * ground;
  return (
    shape.start +
    bloss.change *
      (blossCurvatureShare((bloss.offset + ground) / bloss.full) -
        blossCurvatureShare(bloss.offset / bloss.full))
  );
}
