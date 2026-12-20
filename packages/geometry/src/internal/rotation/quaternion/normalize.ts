import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readNormalizedQuaternion } from "../readNormalizedQuaternion";
import { create } from "./create";

/**
 * Return a unit copy of a quaternion. An all-zero input yields identity.
 *
 * Extreme finite magnitudes are scaled before taking the norm. Nonfinite
 * components can propagate.
 */
export function normalize(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return readNormalizedQuaternion(q, create, undefined);
}
