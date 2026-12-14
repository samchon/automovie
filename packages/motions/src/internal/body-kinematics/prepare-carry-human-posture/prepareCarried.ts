import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    point,
    origin.position,
  );
  return (
    frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
    turn: IAutoMovieQuaternion,
  ): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      frame.position,
      AutoMovieCoreQuaternion.rotateVector(turn, offset),
    );
}
