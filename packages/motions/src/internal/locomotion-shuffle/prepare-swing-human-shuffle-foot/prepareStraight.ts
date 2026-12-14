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
 * A foot's place as it moves straight.
 */
export function prepareStraight(
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const ankle: (ratio: number) => IAutoMovieVector3 =
    AutoMovieCoreVector3.prepareLerp(from.ankle, to.ankle);
  const rotation: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareSlerp(from.rotation, to.rotation);
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => ({
    ankle: ankle(ratio),
    rotation: rotation(ratio),
  });
}
