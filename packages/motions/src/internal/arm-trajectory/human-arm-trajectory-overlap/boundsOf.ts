import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

/**
 * Each segment's screening sphere, in the order of `OWNERS`.
 */
export function boundsOf(
  frame: Pick<IAutoMovieMotionHumanArmGeometry.IFrame, "bounds">,
): readonly IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry[] {
  return [frame.bounds.upper, frame.bounds.lower, frame.bounds.hand];
}
