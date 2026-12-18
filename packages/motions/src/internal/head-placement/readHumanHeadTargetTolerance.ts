import type {
  IAutoMovieMotionError,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieResult,
} from "@automovie/interface";

import { measureFrameTargetDistance } from "../reference-frames/measureFrameTargetDistance";

/**
 * How near a head point must come to its goal, metres: the goal's own
 * position tolerance (a ball's radius, or a box's least half extent), else the
 * defaults' contact point.
 */
export function readHumanHeadTargetTolerance(
  context: IAutoMovieMotionHumanActionContext,
  goal: IAutoMovieMotionHumanEffectorGoal,
  contact: number,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const position: IAutoMovieMotionGoal.ITolerance["position"] =
    goal.tolerance?.position;
  if (position === undefined) return { success: true, value: contact };
  if (position.type === "ball")
    return typeof position.radius === "number"
      ? { success: true, value: position.radius }
      : measureFrameTargetDistance(context, "goal.tolerance.position.radius", position.radius);
  return {
    success: true,
    value: Math.min(
      position.upper.x - position.lower.x,
      position.upper.y - position.lower.y,
      position.upper.z - position.lower.z,
    ) / 2,
  };
}
