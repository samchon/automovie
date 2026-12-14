import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The reader of where each segment's screening sphere lies, in the order of
 * `OWNERS`, at the arm placed.
 */
export function prepareCentres(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
) => readonly IAutoMovieVector3[] {
  const { upper, lower, hand }: IAutoMovieMotionHumanArmGeometry.IFrame["bounds"] =
    frame.bounds;
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): readonly IAutoMovieVector3[] => [
    AutoMovieCoreVector3.add(
      placed.shoulder,
      AutoMovieCoreQuaternion.rotateVector(placed.upper, upper.centre),
    ),
    AutoMovieCoreVector3.add(
      placed.elbow,
      AutoMovieCoreQuaternion.rotateVector(placed.lower, lower.centre),
    ),
    AutoMovieCoreVector3.add(
      placed.wrist,
      AutoMovieCoreQuaternion.rotateVector(placed.hand, hand.centre),
    ),
  ];
}
