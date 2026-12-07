import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IGoal } from "./IGoal";
import type { IReacher } from "./IReacher";
import type { ISolve } from "./ISolve";
import { NONE } from "./NONE";
import { fromTo } from "./fromTo";

/**
 * Prepare cyclic coordinate descent: each link, tip to root, turned so the point
 * lies on the line from its origin to the target, and held within its limit. A
 * link's turn moves only the links after it, so the frames before it stay as
 * they were, and the point follows the link's actual turn about its origin.
 */
export function prepareCcd(
  reacher: IReacher,
  solver: IAutoMovieMotionChain.ISolver,
): ISolve {
  const { links, total, tipPoint }: IReacher = reacher;
  const { iterations, tolerance }: IAutoMovieMotionChain.ISolver = solver;
  const n: number = links.length;
  return (
    goal: IGoal,
    begun: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionChain.IReachResult => {
    const rotations: IAutoMovieQuaternion[] = [...begun];
    const start: IAutoMovieRigidTransform[] = reacher.frames(goal, rotations);
    const startPoint: IAutoMovieVector3 = tipPoint(start[n - 1]!);
    let residual: number = AutoMovieEngineVector3.distance(
      startPoint,
      goal.target,
    );
    if (
      AutoMovieEngineVector3.distance(start[0]!.position, goal.target) >
      total + NONE
    )
      return { rotations, residual };
    for (
      let pass: number = 0;
      pass < iterations && residual > tolerance;
      ++pass
    ) {
      const placed: IAutoMovieRigidTransform[] =
        pass === 0 ? start : reacher.frames(goal, rotations);
      let point: IAutoMovieVector3 =
        pass === 0 ? startPoint : tipPoint(placed[n - 1]!);
      for (let i: number = n - 1; i >= 0; --i) {
        const parent: IAutoMovieRigidTransform =
          i > 0 ? placed[i - 1]! : goal.parent;
        const origin: IAutoMovieVector3 = placed[i]!.position;
        const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          point,
          origin,
        );
        const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          goal.target,
          origin,
        );
        if (
          AutoMovieEngineVector3.length(from) <= NONE ||
          AutoMovieEngineVector3.length(to) <= NONE
        )
          continue;
        const was: IAutoMovieQuaternion = placed[i]!.rotation;
        rotations[i] = links[i]!.spun(parent, rotations[i]!, fromTo(from, to));
        const turned: IAutoMovieRigidTransform = links[i]!.child(
          parent,
          rotations[i]!,
        );
        // The point turns with the link's actual turn, after its limit.
        point = AutoMovieEngineVector3.add(
          origin,
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.multiply(
              turned.rotation,
              AutoMovieEngineQuaternion.inverse(was),
            ),
            from,
          ),
        );
        placed[i] = turned;
      }
      residual = AutoMovieEngineVector3.distance(point, goal.target);
    }
    return { rotations, residual };
  };
}
