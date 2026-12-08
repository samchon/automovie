import type {
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

/**
 * How near a head point must come to its goal, metres: the goal's own
 * position tolerance (a ball's radius, or a box's least half extent), else the
 * defaults' contact point.
 */
export function readHumanHeadTargetTolerance(
  goal: IAutoMovieMotionHumanEffectorGoal,
  contact: number,
): number {
  const position: IAutoMovieMotionGoal.ITolerance["position"] =
    goal.tolerance?.position;
  if (position === undefined) return contact;
  if (position.type === "ball") return position.radius;
  return (
    Math.min(
      position.upper.x - position.lower.x,
      position.upper.y - position.lower.y,
      position.upper.z - position.lower.z,
    ) / 2
  );
}
