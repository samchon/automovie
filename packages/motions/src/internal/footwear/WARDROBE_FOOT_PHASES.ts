
import type { IWardrobeFootPhaseShares } from "./wardrobe-foot-phases/IWardrobeFootPhaseShares";/**
 * Shares of the hold, between the foot's rise and its set down, at which
 * the hand takes the footwear's place, the footwear passes, and the
 * exchange is done.
 */
export const WARDROBE_FOOT_PHASES: Readonly<IWardrobeFootPhaseShares> = {
  grip: 0.24,
  pass: 0.49,
  finish: 0.7,
};
