import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";

/**
 * The share of `vary` a member's timing skill spends, seconds: all of it
 * at novice, a quarter at elite.
 */
export function streetDanceSpread(
  vary: number,
  skill: IAutoMovieMotionHumanSkill,
): number {
  return vary * humanSkillQuantity(skill, "timing", 1, 0.25);
}
