import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEG2RAD, multiply } from "../rotation/quaternion";

/**
 * Prepare `before * turn(axis, swivel) * after` for a swivel in degrees.
 *
 * The product is linear in the cosine and sine of the half swivel, so its two
 * coefficients are formed once.
 */
export function prepareTurnedRotation(
  before: IAutoMovieQuaternion,
  axis: IAutoMovieVector3,
  after: IAutoMovieQuaternion,
): (swivel: number) => IAutoMovieQuaternion {
  const still: IAutoMovieQuaternion = multiply(before, after);
  const turned: IAutoMovieQuaternion = multiply(
    multiply(before, { x: axis.x, y: axis.y, z: axis.z, w: 0 }),
    after,
  );
  return (swivel: number): IAutoMovieQuaternion => {
    const cosine: number = Math.cos((swivel / 2) * DEG2RAD);
    const sine: number = Math.sin((swivel / 2) * DEG2RAD);
    return {
      x: still.x * cosine + turned.x * sine,
      y: still.y * cosine + turned.y * sine,
      z: still.z * cosine + turned.z * sine,
      w: still.w * cosine + turned.w * sine,
    };
  };
}
