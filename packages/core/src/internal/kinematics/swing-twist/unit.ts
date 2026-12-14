import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot as dotVector3 } from "../../vectors/vector3/dot";

/*
 * Whether a vector is unit to rounding.
 */
export function unit(v: IAutoMovieVector3): boolean {
  return Math.abs(dotVector3(v, v) - 1) < 1e-9;
}
