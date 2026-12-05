import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { DIRECTION_MINIMUM } from "./DIRECTION_MINIMUM";

/** Return the norm of a direction only when it is finite and above the minimum. */
export function directionLength(value: IAutoMovieVector3): number | null {
  const length: number = AutoMovieEngineVector3.length(value);
  // A norm that overflowed binary64 divides every component to zero or NaN, so
  // it cannot normalize the direction it measures.
  return length > DIRECTION_MINIMUM && length !== Infinity
    ? length
    : null;
}
