import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { ITimed as IGrappleStancesTimed } from "./ITimed";

/**
 * Convert cumulative phase ratios to the support owner's durations.
 * Parameter keys: The support keys, each with the cumulative ratio at which it
 * ends.
 * Parameter end: The scene's length, seconds.
 * Returns: The support keys with their durations.
 */
export function timed(
  keys: readonly IGrappleStancesTimed[],
  end: number,
): readonly IAutoMovieMotionHumanSupport.IStance[] {
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [];
  let before: number = 0;
  for (const { key, ratio } of keys) {
    stances.push({ ...key, duration: end * (ratio - before) });
    before = ratio;
  }
  return stances;
}
