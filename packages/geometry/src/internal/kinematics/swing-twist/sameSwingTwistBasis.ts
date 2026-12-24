import type { IAutoMovieSwingTwistBasis, IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../../vectors/vector3";

/** Whether two frames of swing and twist have the same axes, within the rounding of unit vectors. */
export function sameSwingTwistBasis(
  a: IAutoMovieSwingTwistBasis.IBasis,
  b: IAutoMovieSwingTwistBasis.IBasis,
): boolean {
  const same = (one: IAutoMovieVector3, other: IAutoMovieVector3): boolean =>
    dot(one, other) >= 1 - 32 * Number.EPSILON;
  return a === b || (same(a.a, b.a) && same(a.f, b.f) && same(a.u, b.u));
}