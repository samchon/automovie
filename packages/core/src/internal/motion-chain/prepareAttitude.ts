import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { IAttitude } from "./IAttitude";
import type { IGoal } from "./IGoal";
import type { ILink } from "./ILink";
import type { IReacher } from "./IReacher";
import type { ISolve } from "./ISolve";
import { prepareReachSolve } from "./prepareReachSolve";
import { prepareReacher } from "./prepareReacher";

/**
 * Prepare the asked attitude kept: the chain short of the tip brings the tip's
 * origin to where the attitude puts it, and the tip takes the attitude within
 * its limit.
 */
export function prepareAttitude(
  reacher: IReacher,
  solver: IAutoMovieMotionChain.IMethod,
): IAttitude {
  const n: number = reacher.links.length;
  const tip: ILink = reacher.links[n - 1]!;
  const inverseRest: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    tip.rest.rotation,
  );
  const shorter: ISolve | null =
    n > 1
      ? prepareReachSolve(
          prepareReacher(
            reacher.links.slice(0, -1),
            reacher.segments.slice(0, -1),
          ),
          solver,
        )
      : null;
  return (
    goal: IGoal,
    start: readonly IAutoMovieQuaternion[],
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieMotionChain.IReachResult => {
    const asked: IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.normalize(rotation);
    // The tip's origin is where the attitude puts it for the point to land
    // on the target; the links before it reach that origin.
    const rotations: IAutoMovieQuaternion[] =
      shorter === null
        ? [...start]
        : [
            ...shorter(
              {
                parent: goal.parent,
                target: AutoMovieCoreVector3.subtract(
                  goal.target,
                  reacher.tipOffset(asked),
                ),
                ...(goal.pole === undefined ? {} : { pole: goal.pole }),
              },
              start.slice(0, n - 1),
            ).rotations,
            start[n - 1]!,
          ];
    const placed: IAutoMovieRigidTransform[] = reacher.frames(goal, rotations);
    const parent: IAutoMovieRigidTransform =
      n > 1 ? placed[n - 2]! : goal.parent;
    rotations[n - 1] = tip.project(
      AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.multiply(
            inverseRest,
            AutoMovieCoreQuaternion.inverse(parent.rotation),
          ),
          asked,
        ),
      ),
    );
    const frame: IAutoMovieRigidTransform = tip.child(
      parent,
      rotations[n - 1]!,
    );
    return {
      rotations,
      residual: AutoMovieCoreVector3.distance(
        reacher.tipPoint(frame),
        goal.target,
      ),
      turn:
        (AutoMovieCoreQuaternion.angle(frame.rotation, asked) * 180) /
        Math.PI,
    };
  };
}
