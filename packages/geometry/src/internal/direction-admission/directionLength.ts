import type { IAutoMovieVector3 } from "@automovie/interface";

import { length } from "../vectors/vector3/length";
import { DIRECTION_MINIMUM } from "./DIRECTION_MINIMUM";

/** Return the norm of a direction only when it is finite and has all its digits. */
export function directionLength(value: IAutoMovieVector3): number | null {
  const norm: number = length(value);
  // A norm that overflowed binary64 divides every component to zero or NaN, so
  // it cannot normalize the direction it measures.
  return norm >= DIRECTION_MINIMUM && norm !== Infinity ? norm : null;
}
