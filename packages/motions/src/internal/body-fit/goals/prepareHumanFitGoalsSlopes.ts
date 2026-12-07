import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareVelocity,
} from "./prepare-human-fit-goals-slopes/prepareVelocity";
import { prepareHumanFitGoalsRays } from "./prepareHumanFitGoalsRays";

/**
 * The included angle's analytic derivative per posture-variable unit.
 * Parameter moves: The bones each variable moves, in motion order.
 * Parameter target: The three landmarks.
 * Returns: The reader of the radians per variable's unit, in motion order,
 * from the same bones the motions were derived from and the existing geometric
 * Jacobian's variable motions.
 * At collinear rays, where the unsigned angle has no unique
 * derivative.
 */
export function prepareHumanFitGoalsSlopes(
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][],
  target: IAutoMovieMotionHumanFitGoals.IAngle,
): (
  bones: IAutoMovieResolvedBones,
  motions: readonly IAutoMovieMotionHumanJacobian.IMotion[],
) => number[] {
  const rays = prepareHumanFitGoalsRays(target);
  const first = prepareVelocity(target.points[0], moves);
  const vertex = prepareVelocity(target.points[1], moves);
  const last = prepareVelocity(target.points[2], moves);
  return (
    bones: IAutoMovieResolvedBones,
    motions: readonly IAutoMovieMotionHumanJacobian.IMotion[],
  ): number[] => {
    const [u, v]: [IAutoMovieVector3, IAutoMovieVector3] = rays(bones);
    const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(u, v);
    const length: number = AutoMovieEngineVector3.length(cross);
    if (length <= 0)
      throw new Error(
        "An included-angle fit needs a noncollinear starting configuration",
      );
    const n: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      cross,
      1 / length,
    );
    const gu: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.cross(u, n),
      1 / AutoMovieEngineVector3.dot(u, u),
    );
    const gv: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.cross(n, v),
      1 / AutoMovieEngineVector3.dot(v, v),
    );
    const atFirst = first(bones);
    const atVertex = vertex(bones);
    const atLast = last(bones);
    return motions.map(
      (motion: IAutoMovieMotionHumanJacobian.IMotion, i: number): number => {
        const a: IAutoMovieVector3 = atFirst(motion, i);
        const b: IAutoMovieVector3 = atVertex(motion, i);
        const c: IAutoMovieVector3 = atLast(motion, i);
        return (
          AutoMovieEngineVector3.dot(
            gu,
            AutoMovieEngineVector3.subtract(a, b),
          ) +
          AutoMovieEngineVector3.dot(gv, AutoMovieEngineVector3.subtract(c, b))
        );
      },
    );
  };
}
