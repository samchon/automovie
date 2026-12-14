import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare a hand's contact point in the world.
 *
 * @param contact The contact in the hand's frame from the wrist.
 * @returns The reader of the point at the arm placed.
 */
export function preparePad(
  contact: IAutoMovieVector3,
): (placed: Pick<IAutoMovieMotionHumanArmGeometry.IPlaced, "wrist" | "hand">) => IAutoMovieVector3 {
  return (
    placed: Pick<IAutoMovieMotionHumanArmGeometry.IPlaced, "wrist" | "hand">,
  ): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      placed.wrist,
      AutoMovieCoreQuaternion.rotateVector(placed.hand, contact),
    );
}
