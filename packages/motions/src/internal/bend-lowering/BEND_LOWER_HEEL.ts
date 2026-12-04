import type { BendLowerStrategy } from "./BendLowerStrategy";

/**
 * Heel lift by strategy at full depth, degrees (provisional: only the squat
 * outruns the ankle's dorsiflexion).
 */
export const BEND_LOWER_HEEL: Readonly<Record<BendLowerStrategy, number>> = {
  stoop: 0,
  semiSquat: 0,
  squat: 30,
};
