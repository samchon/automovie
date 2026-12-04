import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";

import { HumanSkill } from "../../skill/internal/HumanSkill";

/**
 * The share of `vary` a member's timing skill spends, seconds: all of it
 * at novice, a quarter at elite.
 */
export function streetDanceSpread(
  vary: number,
  skill: IAutoMovieMotionHumanSkill,
): number {
  return vary * HumanSkill.quantity(skill, "timing", 1, 0.25);
}
