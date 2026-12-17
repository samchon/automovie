import { AutoMovieCoreMotionSampling } from "@automovie/core";

import type { AutoMovieArchetypeQuadrupedMotion } from "../../animals/domestic/AutoMovieArchetypeQuadrupedMotion";

/** Prepare a foot's normalized progress between lift-off and landing. */
export function prepareSwingQuadrupedMotionArchetype(): (
  u: number,
) => AutoMovieArchetypeQuadrupedMotion.ISwingResult {
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  // Sample the existing quintic by its first-half value and exact time symmetry.
  function progress(u: number): number {
    return u <= 0.5 ? share(u) : 1 - share(1 - u);
  }
  return (u: number): AutoMovieArchetypeQuadrupedMotion.ISwingResult => {
    if (u < 0 || u > 1)
      throw new RangeError("A quadruped swing share must be within [0, 1]");
    return {
      along: progress(u),
      rise: progress(2 * Math.min(u, 1 - u)),
    };
  };
}
