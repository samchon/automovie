import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../vectors/vector3";

/*
 * The normal share of the impulse a body actually received, along its side's
 * sign; zero when it received none.
 */
export function received(
  impulse: IAutoMovieVector3 | null,
  normal: IAutoMovieVector3,
  sign: number,
): number {
  return impulse
    ? Math.max(0, sign * dot(normal, impulse))
    : 0;
}
