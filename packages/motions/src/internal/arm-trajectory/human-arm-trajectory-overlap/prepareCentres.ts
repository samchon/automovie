import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    AutoMovieEngineVector3.add(
      placed.shoulder,
      AutoMovieEngineQuaternion.rotateVector(placed.upper, upper.centre),
    ),
    AutoMovieEngineVector3.add(
      placed.elbow,
      AutoMovieEngineQuaternion.rotateVector(placed.lower, lower.centre),
    ),
    AutoMovieEngineVector3.add(
      placed.wrist,
      AutoMovieEngineQuaternion.rotateVector(placed.hand, hand.centre),
    ),
  ];
}
