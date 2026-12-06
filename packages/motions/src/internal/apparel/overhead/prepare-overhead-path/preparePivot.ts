import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * A loop point's world place on a frame.
 */
export function preparePivot(
  local: IAutoMovieVector3,
): (frame: IAutoMovieRigidTransform) => IAutoMovieVector3 {
  return (frame: IAutoMovieRigidTransform): IAutoMovieVector3 =>
    AutoMovieEngineRigidTransform.preparePoint(frame)(local);
}
