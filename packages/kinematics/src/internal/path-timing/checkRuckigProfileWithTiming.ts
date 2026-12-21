import { checkRuckigProfile } from "./checkRuckigProfile";
import type { IRuckigProfileDraft } from "./IRuckigProfileDraft";
import type { RuckigControlSigns } from "./RuckigControlSigns";
import type { RuckigReachedLimits } from "./RuckigReachedLimits";

const J_EPS = 1e-12;

/**
 * Verify candidate Step 2 profile against limits and optional reduced jerk bound.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/profile.hpp:257-275 (MIT).
 */
export function checkRuckigProfileWithTiming(
  draft: IRuckigProfileDraft,
  controlSigns: RuckigControlSigns,
  limits: RuckigReachedLimits,
  jf: number,
  vMax: number,
  vMin: number,
  aMax: number,
  aMin: number,
  jMax?: number,
): boolean {
  if (jMax !== undefined && Math.abs(jf) >= Math.abs(jMax) + J_EPS) return false;
  return checkRuckigProfile(draft, controlSigns, limits, jf, vMax, vMin, aMax, aMin, false);
}
