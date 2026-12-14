import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readNormalizedQuaternionScalars } from "../readNormalizedQuaternionScalars";
import { create } from "./create";

/**
 * Return the conjugate normalized to a unit quaternion.
 *
 * This is the reverse rotation for a unit input. A zero input yields
 * identity. The result is a fresh quaternion.
 */
export function inverse(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return readNormalizedQuaternionScalars(
    -q.x,
    -q.y,
    -q.z,
    q.w,
    create,
    undefined,
  );
}
