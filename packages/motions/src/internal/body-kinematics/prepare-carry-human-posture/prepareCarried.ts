import type {
  IAutoMovieVector3,
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";

/**
 * A world point carried by the frame.
 * Parameter point: The point when the frame was at `origin`.
 * Parameter origin: The carrying frame then.
 * Returns: The reader of the point from the frame and its turn since.
 */
export function prepareCarried(
  point: IAutoMovieVector3,
  origin: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
): (
  frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
  turn: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    point,
    origin.position,
  );
  return (
    frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
    turn: IAutoMovieQuaternion,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(turn, offset),
    );
}
