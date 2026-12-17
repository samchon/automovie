import type { IAutoMovieAngleRange } from "@automovie/interface";

import { HALF_RADIANS } from "./HALF_RADIANS";
import type { IBilinearBoundary } from "./IBilinearBoundary";

/**
 * Share identical boundaries while keeping distinct signed zeros, each with its
 * half-angle components.
 */
export function bilinearBoundaries(
  range: IAutoMovieAngleRange,
): readonly IBilinearBoundary[] {
  const angles: readonly number[] = Object.is(range.min, range.max)
    ? [range.min]
    : [range.min, range.max];
  return angles.map(
    (angle: number): IBilinearBoundary => ({
      angle,
      cosine: Math.cos(angle * HALF_RADIANS),
      sine: Math.sin(angle * HALF_RADIANS),
    }),
  );
}
