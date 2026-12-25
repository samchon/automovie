import type { IAutoMovieVector3 } from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { length } from "../vectors/vector3/length";

/** Return the norm of a direction only when it is finite and has all its digits. */
export function directionLength(value: IAutoMovieVector3): number | null {
  const norm: number = length(value);
  // A shorter vector has lost the digits its direction needs. Every longer one
  // normalizes to full precision, whatever unit its author wrote it in.
  // A norm that overflowed binary64 divides every component to zero or NaN, so
  // it cannot normalize the direction it measures.
  return norm >= MINIMUM_NORMAL_BINARY64 && norm !== Infinity ? norm : null;
}
