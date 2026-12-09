import type { IHumanNeutralShoulderParams } from "../../internal/trunk-connections/neutral-shoulder/IHumanNeutralShoulderParams";

/**
 * F1 specimen parameter preset for resting neutral shoulder abduction
 * clearance (`Derived` clearance geometry + `ESTIMATE` 2 mm gap in
 * `f1-rules.md`): 5 mm depth bins, 8 mm anteroposterior bins, 2 mm minimum
 * skin-to-skin clearance gap, and 120 angular samples per ring.
 *
 * Provisional status: single-specimen clearance and discretization preset;
 * replace once coupled scapular-humeral rest posture with soft-tissue contact
 * is calibrated across subjects.
 */
export const HUMAN_F1_NEUTRAL_SHOULDER_PARAMS: IHumanNeutralShoulderParams = {
  depthBinMm: 5,
  forwardBinMm: 8,
  clearanceGapMm: 2,
  ringPhases: 120,
};
