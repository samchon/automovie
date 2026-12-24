import type { IAutoMovieMotionTrajectory as Trajectory } from "@automovie/interface";

import { buildMotionTrajectoryLegs } from "./buildMotionTrajectoryLegs";
import { buildTimedMotionTrajectory } from "./buildTimedMotionTrajectory";
import { refuseTrajectory } from "./refuseTrajectory";

/** Plan the root course and its cues for a directly bound entity. */
export function planTrajectory(
  source: Trajectory.ITrajectory | Trajectory.ITimed,
): Trajectory.IResult {
  const result: Trajectory.IResult = source.kind === "timed"
    ? buildTimedMotionTrajectory(source.samples)
    : buildMotionTrajectoryLegs(source);
  if (!result.success) return result;
  const { length, end, knots, peak } = result.value;
  if (!Number.isFinite(length) || !Number.isFinite(peak) || !Number.isFinite(end) ||
      !knots.length || !(knots[0]! < end) || knots.some((t, i) =>
        !Number.isFinite(t) || (i > 0 && t <= knots[i - 1]!)))
    return refuseTrajectory("time", end, "The route cannot resolve its film clock.",
      "Use finite distances and distinct representable times.");
  return result;
}
