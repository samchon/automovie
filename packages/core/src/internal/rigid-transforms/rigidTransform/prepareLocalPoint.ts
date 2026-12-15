import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";

/**
 * Prepare the reading of points of a frame's parent in the frame, the inverse
 * of {@link preparePoint}.
 *
 * @param frame The frame.
 * @returns A reader of a point `world` of the frame's parent in the frame,
 *   metres.
 */
export function prepareLocalPoint(
  frame: IAutoMovieRigidTransform,
): (world: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    frame.rotation,
  );
  return (world: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(world, frame.position),
    );
}
