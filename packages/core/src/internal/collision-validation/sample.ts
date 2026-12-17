import type { IAutoMovieSweptCapsuleCollision } from "@automovie/interface";

import type { ISweepSample } from "./ISweepSample";
import { samplePoint } from "./samplePoint";

/**
 * Enclose an affine read once for both endpoints of each segment.
 */
export function sample(
  first: IAutoMovieSweptCapsuleCollision.ISpan,
  second: IAutoMovieSweptCapsuleCollision.ISpan,
  at: number,
): ISweepSample {
  return {
    at,
    first: [
      samplePoint(first.a0, first.a1, at),
      samplePoint(first.b0, first.b1, at),
    ],
    second: [
      samplePoint(second.a0, second.a1, at),
      samplePoint(second.b0, second.b1, at),
    ],
  };
}
