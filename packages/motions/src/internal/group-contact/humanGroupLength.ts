import type { IAutoMovieVector3 } from "@automovie/interface";

import { upperFloat64 as upper } from "./upperFloat64";

/** The sum of absolute components bounds the Euclidean lever length above. */
export function humanGroupLength({ x, y, z }: IAutoMovieVector3): number {
  return upper(upper(Math.abs(x) + Math.abs(y)) + Math.abs(z));
}
