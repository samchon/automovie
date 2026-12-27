import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IMoving } from "./IMoving";
import { frameFromDirections } from "./frameFromDirections";

/** Place and velocity of a frame given translations and a rotation vector in degrees. */
export function motionFromDirections(
  values: Float64Array,
  rates: Float64Array,
): IMoving {
  // The turn is one vector, whose rate is the turning speed only through this matrix.
  const jacobian: Float64Array = new Float64Array(9);
  const { radians } = AutoMovieGeometryMath;
  const at: IAutoMovieRigidTransform = frameFromDirections(values);
  const { x, y, z, w } = at.rotation;
  AutoMovieGeometryRotationVectorOperations.leftJacobianOfTurn(
    radians(values[3]!),
    radians(values[4]!),
    radians(values[5]!),
    [x, y, z, w],
    0,
    jacobian,
    0,
  );
  const turning = (row: number): number =>
    jacobian[3 *
      row]! * rates[3]! +
      jacobian[3 * row +
      1]! * rates[4]! +
      jacobian[3 * row +
      2]! * rates[5]!;
  return {
    at,
    velocity: {
      linear: { x: rates[0]!, y: rates[1]!, z: rates[2]! },
      angular: { x: turning(0), y: turning(1), z: turning(2) },
    },
  };
}
