import type {
  IAutoMovieModelAnchor,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { nearestCirclePlane } from "../rotation/rotationOperations/nearestCirclePlane";
import { UP } from "../vectors/vector3/UP";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";

/**
 * The turn within limits that brings a point nearest to a plane,
 * {@link nearestCirclePlane}.
 *
 * @param centre A point of the axis.
 * @param axis The unit axis.
 * @param arm The point from the centre before the turn.
 * @param plane The plane through this frame, square to its `+Y`.
 * @param limits Least and greatest turn, degrees.
 * @returns Radians.
 * @throws {Error} If the limits are out of order or beyond one whole turn.
 */
export function nearestModelTurn(
  centre: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  arm: IAutoMovieVector3,
  plane: IAutoMovieRigidTransform,
  { min, max }: Readonly<IAutoMovieModelAnchor.ITurns>,
): number {
  if (!(min >= -360 && min <= max && max <= 360))
    throw new Error(
      `a turn from ${min} to ${max} degrees has no order or passes a whole turn`,
    );
  const normal: IAutoMovieVector3 = rotateVector(plane.rotation, UP);
  return nearestCirclePlane(
    normal,
    arm,
    axis,
    dot(normal, subtract(plane.position, centre)),
    { min: (min * Math.PI) / 180, max: (max * Math.PI) / 180 },
  );
}
