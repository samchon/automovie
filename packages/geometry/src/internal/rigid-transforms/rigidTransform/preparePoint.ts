import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";

/**
 * Prepare the placement of points given in a frame in the frame's parent:
 * `position + rotation p`, Drake's `X * p`.
 *
 * @reference [Drake](https://github.com/RobotLocomotion/drake): the placement of a
 * point
 * @param frame The frame.
 * @returns A reader of the place in the frame's parent of a point `local` of
 *   the frame, metres.
 */
export function preparePoint(
  frame: IAutoMovieRigidTransform,
): (local: IAutoMovieVector3) => IAutoMovieVector3 {
  return (local: IAutoMovieVector3): IAutoMovieVector3 => {
    const position: IAutoMovieVector3 = frame.position;
    const point: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      frame.rotation,
      local,
    );
    point.x = position.x + point.x;
    point.y = position.y + point.y;
    point.z = position.z + point.z;
    return point;
  };
}
