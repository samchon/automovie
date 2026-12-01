import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The goal's positional tolerance's width along a world direction: a ball's
 * diameter, or a box's extent along the direction in the target frame; none
 * for a goal that states no positional tolerance.
 */
export function humanReachVariationWidth(
  goal: IAutoMovieMotionHumanEffectorGoal,
  rotation: IAutoMovieQuaternion,
  direction: IAutoMovieVector3,
): number | undefined {
  const position = goal.tolerance?.position;
  if (position === undefined) return undefined;
  if (position.type === "ball") return 2 * position.radius;
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(rotation),
    direction,
  );
  return (
    Math.abs(local.x) * (position.upper.x - position.lower.x) +
    Math.abs(local.y) * (position.upper.y - position.lower.y) +
    Math.abs(local.z) * (position.upper.z - position.lower.z)
  );
}
