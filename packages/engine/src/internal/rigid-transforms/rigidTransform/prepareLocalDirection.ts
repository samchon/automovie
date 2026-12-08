import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";

/**
 * Prepare the reading of directions of a frame's parent in the frame, the
 * inverse of {@link prepareDirection}.
 *
 * @param frame The frame.
 * @returns A reader of a direction `world` of the frame's parent in the
 *   frame, of the same length.
 */
export function prepareLocalDirection(
  frame: IAutoMovieRigidTransform,
): (world: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  return (world: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(inverse, world);
}
