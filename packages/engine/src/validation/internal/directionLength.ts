import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * Measure a direction whose norm can support validation and normalization.
 * Parameter value: The direction, which need not already have unit length.
 * Returns: Its representable norm above the minimum, or null if unusable.
 */
export function directionLength(value: IAutoMovieVector3): number | null {
  const length: number = AutoMovieEngineVector3.length(value);
  // A norm that overflowed binary64 divides every component to zero or NaN, so
  // it cannot normalize the direction it measures.
  return length > directionLength.MINIMUM && length !== Infinity
    ? length
    : null;
}

/*
 * The minimum magnitude that carries a direction in validation.
 */
export namespace directionLength {
  /*
   * Directions at or below this norm are indistinguishable from zero.
   */
  export const MINIMUM: number = 1e-12;
}
