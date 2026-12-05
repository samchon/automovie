import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFitGoalsBounds } from "./humanFitGoalsBounds";
import { prepareHumanFitGoalsRays } from "./prepareHumanFitGoalsRays";

/**
 * The actual unsigned angle, radians.
 * Parameter target: The three landmarks and valid desired angle.
 * Returns: The reader of the included angle, radians, from the resolved bones.
 * If the target is invalid or either ray has zero length.
 */
export function prepareHumanFitGoalsAngle(
  target: IAutoMovieMotionHumanFitGoals.IAngle,
): (bones: IAutoMovieResolvedBones) => number {
  try {
    humanFitGoalsBounds(target);
  } catch (refused) {
    return (): number => {
      throw refused;
    };
  }
  const rays = prepareHumanFitGoalsRays(target);
  return (bones: IAutoMovieResolvedBones): number => {
    const [u, v]: [IAutoMovieVector3, IAutoMovieVector3] = rays(bones);
    return Math.atan2(
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(u, v)),
      AutoMovieEngineVector3.dot(u, v),
    );
  };
}
