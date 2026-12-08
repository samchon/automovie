import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    AutoMovieEngineVector3.prepareLerp(from.ankle, to.ankle);
  const rotation: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => ({
    ankle: ankle(ratio),
    rotation: rotation(ratio),
  });
}
