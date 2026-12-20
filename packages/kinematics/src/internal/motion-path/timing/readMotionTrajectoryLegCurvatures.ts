import type { IMotionTrajectoryPathRow } from "../geometry/IMotionTrajectoryPathRow";
import { prepareMotionTrajectoryCurvature } from "../geometry/prepareMotionTrajectoryCurvature";

/**
 * The greatest curvature on each leg's eased rows: a clothoid's, or the
 * easements a transition inserted into a straight.
 */
export function readMotionTrajectoryLegCurvatures(
  rows: readonly IMotionTrajectoryPathRow[],
  count: number,
): number[] {
  const steepest: number[] = Array.from({ length: count }, (): number => 0);
  for (const row of rows)
    if (row.shape.type === "clothoid")
      steepest[row.index] = Math.max(
        steepest[row.index]!,
        Math.abs(row.shape.start),
        Math.abs(prepareMotionTrajectoryCurvature(row.shape)(row.run)),
      );
  return steepest;
}
