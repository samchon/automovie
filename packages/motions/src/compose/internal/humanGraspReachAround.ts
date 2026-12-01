import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IHumanGraspFrame } from "./HumanGrasp";

/*
 * A target turned about its wrapped axis through the axis point, as a
 * cylinder's grip may be taken from any side; all its fields are kept and only
 * its approach turns.
 * Parameter target: The target, or its hand-only view.
 * Returns: The reader of the target turned by degrees about the wrapped axis.
 */
export function prepareHumanGraspReachAround<Target extends IHumanGraspFrame>(
  target: Target,
): (turn: number) => Target {
  return (turn: number): Target => ({
    ...target,
    approach: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.fromAxisAngle(target.axis, turn),
      target.approach,
    ),
  });
}
