import type { IAutoMovieVector3 } from "@automovie/interface";

import { measureConvexSeparation } from "./measureConvexSeparation";

/** Bound convex separation without an optional work refusal. */
export function boundConvexSeparation(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
  sufficient: number = Infinity,
  spend?: () => void,
): number {
  const charge: (() => void) | undefined = spend === undefined
    ? undefined
    : () => {
      spend();
    };
  return measureConvexSeparation(a, b, sufficient, charge)!;
}
