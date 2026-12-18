import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { UP } from "../../vectors/vector3/UP";
import { dot } from "../../vectors/vector3/dot";
import { subtract } from "../../vectors/vector3/subtract";

/**
 * How far a point goes along a line until it meets a plane.
 *
 * Follows `Ray.distanceToPlane` of three.js `7817146e97` (`src/math/Ray.js`), but
 * a plane behind the point gives a negative distance.
 *
 * @param from The point.
 * @param toward The line's unit direction.
 * @param plane A frame on the plane, whose `+Y` is square to it.
 * @throws {Error} If the line runs along the plane.
 */
export function reachModelPlane(
  from: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  plane: IAutoMovieRigidTransform,
): number {
  const normal: IAutoMovieVector3 = rotateVector(plane.rotation, UP);
  const pace: number = dot(toward, normal);
  if (!(Math.abs(pace) > ALONG))
    throw new Error("the point moves along its plane, so it never passes it");
  return dot(subtract(plane.position, from), normal) / pace;
}

/**
 * The slope a unit direction keeps to a plane it runs along once both are
 * rotated in double precision.
 */
const ALONG: number = 1e-12;
