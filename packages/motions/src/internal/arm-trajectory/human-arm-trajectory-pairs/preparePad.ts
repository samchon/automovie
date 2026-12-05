import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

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
    AutoMovieEngineVector3.add(
      placed.wrist,
      AutoMovieEngineQuaternion.rotateVector(placed.hand, contact),
    );
}
