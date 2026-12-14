import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A placement between two others: the ankle on the straight line and the
 * rotation turned by spherical interpolation.
 * Parameter from: The placement at ratio 0.
 * Parameter to: The placement at ratio 1.
 * Returns: The reader of the placement from how far along; not clamped for the
 * ankle, clamped to [0, 1] for the rotation.
 */
export function prepareHumanLegPhraseBetween(
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const way: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    to.ankle,
    from.ankle,
  );
  const turn: (u: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareSlerp(from.rotation, to.rotation);
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => ({
    ankle: AutoMovieCoreVector3.add(
      from.ankle,
      AutoMovieCoreVector3.scale(way, ratio),
    ),
    rotation: turn(Math.min(1, Math.max(0, ratio))),
  });
}
