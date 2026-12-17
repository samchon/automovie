import type { IHumanDigitFanSampling } from "./IHumanDigitFanSampling";

/**
 * Own / ESTIMATE. Preserve the study's half-degree search and four-decimal
 * headings. Bracket a child's cut by two radial reaches on either side of
 * the axial crossing. Individual station lines must straddle the plane.
 * Refinement ends at a nanometre in the millimetre chart or the iteration cap.
 */
export const HUMAN_DIGIT_FAN_SAMPLING: IHumanDigitFanSampling = {
  valleyIntervals: 720,
  valleyBisections: 50,
  rootPhases: 64,
  rootBisections: 60,
  rootToleranceMm: 1e-6,
  rootBracketRadii: 2,
  rootIntervals: 16,
  headingPhases: 256,
  headingScale: 1e4,
};
