import type { IHumanNeutralThumbParams } from "../../internal/limbs/neutral-thumb/IHumanNeutralThumbParams";

/**
 * Pure F1 experimental specimen preset for the CMC neutral-0 thumb adduction
 * clearance solver (`solveHumanNeutralThumbRotation`).
 *
 * Provenance and maturity:
 * - `footToleranceMm: 1e-6` (`ESTIMATE`): tangential convergence tolerance on
 *   the hand sheet's stationary-foot projection, matching production seed
 *   precision.
 * - `clearanceMm: 0` (`Derived`): exact zero-penetration tangency contact
 *   between distal thumb skin and hand skin in Neutral-0 adduction.
 * - Frame and digit names (`"finger.thumb"`, `"hand"`, `"thumb.metacarpal"`)
 *   bind the general clearance law to the canonical hand skeleton topology.
 *
 * Provisional limitation: assumes rigid-body tangency without soft-tissue
 * compliance; calibrated and checked on one experimental specimen.
 */
export const HUMAN_F1_NEUTRAL_THUMB_PARAMS: IHumanNeutralThumbParams = {
  footToleranceMm: 1e-6,
  clearanceMm: 0,
  thumbDigitName: "finger.thumb",
  handFrameName: "hand",
  thumbFrameName: "thumb.metacarpal",
};
