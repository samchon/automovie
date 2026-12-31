import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readQuaternionProduct } from "../readQuaternionProduct";
import { create } from "./create";

/**
 * Return the Hamilton product of two quaternions.
 *
 * For rotations, the right operand acts first. Unit inputs produce a unit
 * rotation to rounding, and the result is fresh.
 */
export function multiply(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return readQuaternionProduct(
    a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w, create,
  );
}
