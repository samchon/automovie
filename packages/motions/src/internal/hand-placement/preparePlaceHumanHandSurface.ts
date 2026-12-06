import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  placeHumanHandSurfaceOnBone as placed,
} from "../../internal/hand-kinematics/placeHumanHandSurfaceOnBone";

/**
 * Place the wrist whose rigidly carried local hand surface meets a world point.
 * Parameter local: The surface point relative to the wrist, in the hand rest frame,
 * metres.
 * Returns: The reader of a fresh wrist point and the original borrowed rotation
 * from the desired world surface point, metres, and the hand's original world
 * rotation from rest, without added normalization.
 */
export function preparePlaceHumanHandSurface(
  local: IAutoMovieVector3,
): (
  at: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
) => IAutoMovieMotionHumanHand.IWrist {
  return (
    at: IAutoMovieVector3,
    turn: IAutoMovieQuaternion,
  ): IAutoMovieMotionHumanHand.IWrist =>
    placed(at, turn, AutoMovieEngineQuaternion.rotateVector(turn, local));
}
