import { HUMAN_SKIN_STEP_GLIDE } from "./HUMAN_SKIN_STEP_GLIDE";

/** A step from 0 at 0 to 1 at 1 with a level middle and cubic shoulders. */
export function humanSkinStepGlide(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x > 0.5) return 1 - humanSkinStepGlide(1 - x);
  const level: number = 1 / (1 - HUMAN_SKIN_STEP_GLIDE);
  if (x >= HUMAN_SKIN_STEP_GLIDE)
    return level *
    (HUMAN_SKIN_STEP_GLIDE / 2 + x -
    HUMAN_SKIN_STEP_GLIDE);
  const u: number = x / HUMAN_SKIN_STEP_GLIDE;
  return level * HUMAN_SKIN_STEP_GLIDE * u * u * u * (1 - u / 2);
}
