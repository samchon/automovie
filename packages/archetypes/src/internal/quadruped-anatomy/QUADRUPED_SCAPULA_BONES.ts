import type { QuadrupedScapulaBone } from "./QuadrupedScapulaBone";
import type { QuadrupedScapulaFore } from "./QuadrupedScapulaFore";

/**
 * Each fore limb's shoulder blade, which is also the id of the part that
 * draws it.
 */
export const QUADRUPED_SCAPULA_BONES: Readonly<Record<QuadrupedScapulaFore, QuadrupedScapulaBone>> = {
  leftFore: "leftForeScapula",
  rightFore: "rightForeScapula",
};
