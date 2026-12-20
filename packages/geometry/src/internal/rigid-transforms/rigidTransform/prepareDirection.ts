import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";

/**
 * Prepare the turn of directions given in a frame into the frame's parent;
 * the frame's position does not move them.
 *
 * @param frame The frame.
 * @returns A reader of a direction `local` of the frame in the frame's
 *   parent, of the same length.
 */
export function prepareDirection(
  frame: IAutoMovieRigidTransform,
): (local: IAutoMovieVector3) => IAutoMovieVector3 {
  return (local: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(frame.rotation, local);
}
