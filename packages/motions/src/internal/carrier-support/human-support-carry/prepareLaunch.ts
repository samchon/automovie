import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanSupportCarry, IAutoMovieMotionPropLaunch, IAutoMovieMotionHumanSupportFrame, IAutoMovieVector3 } from "@automovie/interface";

import type { LaunchContext } from "./LaunchContext";
import { prepareAt as humanSupportFramePrepareAt } from "../human-support-frame/prepareAt";

/**
 * A launch planned at the start carried to its second: its point and rotation
 * by the carry, its velocity relative to the support turned by the carry's
 * turn, the support's own velocity there (which the act already added) kept.
 * Parameter context: The action's context.
 * Parameter carry: The carry to a film second.
 * Returns: A reader of the carried launch.
 */
export function prepareLaunch(
  context: Pick<IAutoMovieMotionHumanActionContext, LaunchContext>,
  carry: (t: number) => IAutoMovieMotionHumanSupportCarry.ICarry,
): (l: IAutoMovieMotionPropLaunch) => IAutoMovieMotionPropLaunch {
  const supportAt: (
    t: number,
  ) => IAutoMovieMotionHumanSupportFrame.IFrame =
    humanSupportFramePrepareAt(context);
  return (l: IAutoMovieMotionPropLaunch): IAutoMovieMotionPropLaunch => {
    const carried: IAutoMovieMotionHumanSupportCarry.ICarry = carry(
      context.offset + l.time,
    );
    const support: IAutoMovieVector3 = supportAt(
      context.offset + l.time,
    ).velocity;
    return {
      ...l,
      point: carried.point(l.point),
      velocity: AutoMovieEngineVector3.add(
        AutoMovieEngineQuaternion.rotateVector(
          carried.turn,
          AutoMovieEngineVector3.subtract(l.velocity, support),
        ),
        support,
      ),
      ...(l.rotation === undefined
        ? {}
        : {
            rotation: AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(carried.turn, l.rotation),
            ),
          }),
    };
  };
}
