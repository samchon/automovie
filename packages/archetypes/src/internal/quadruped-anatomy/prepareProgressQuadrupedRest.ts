import { AutoMovieCoreMotionSampling } from "@automovie/core";

import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/domestic/AutoMovieArchetypeQuadrupedRestPlan";

/**
 * A window holds either endpoint outside its movement and follows minimum jerk
 * inside.
 */
export function prepareProgressQuadrupedRest(
  span: AutoMovieArchetypeQuadrupedRestPlan.IWindow,
): (value: number) => number {
  const { profile }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (value: number): number => {
    if (value <= span.startShare) return 0;
    if (value >= span.endShare) return 1;
    return profile(
      (value - span.startShare) / (span.endShare - span.startShare),
    ).s;
  };
}
