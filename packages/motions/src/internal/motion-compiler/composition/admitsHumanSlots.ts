import type { IAutoMovieMotionHumanAuthoring } from "@automovie/interface";

/**
 * Test earlier admission without observing the wrapped value or introducing
 * another pose layer. A suppressed slot cannot authorize any later work.
 */
export function admitsHumanSlots(
  slots: readonly number[],
  base: IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined,
  parts: readonly (IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined)[],
): boolean {
  for (const slot of slots) {
    const required: IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined =
      slot === 0 ? base : parts[slot - 1];
    if (required === undefined || ("success" in required &&
      !required.success))
      return false;
  }
  return true;
}
