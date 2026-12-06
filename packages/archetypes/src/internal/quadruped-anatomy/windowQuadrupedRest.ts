import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedRestPlan";

/**
 * Copy one normalized movement window; zero-duration movement is not admitted.
 */
export function windowQuadrupedRest(
  value: AutoMovieArchetypeQuadrupedRestPlan.IWindow,
): AutoMovieArchetypeQuadrupedRestPlan.IWindow {
  const start: number = value.startShare;
  const end: number = value.endShare;
  if (start < 0 || end > 1 || start >= end)
    throw new RangeError("Rest movement windows require 0 <= start < end <= 1");
  return { startShare: start, endShare: end };
}
