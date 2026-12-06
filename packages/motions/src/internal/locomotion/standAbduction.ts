import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * The shoulder abduction a body's relaxed arms hang at, degrees (`relaxed`):
 * the one a swinging or raised arm keeps across the body.
 * Parameter body: The body.
 * Returns: Degrees.
 */
export function standAbduction(body: IAutoMovieMotionHumanBody): number {
  return body.relaxed.leftUpperArm![1];
}
