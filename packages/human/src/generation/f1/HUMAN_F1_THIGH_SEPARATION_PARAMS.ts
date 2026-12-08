import type { IHumanThighSeparationParams } from "../../internal/trunk-connections/thigh-separation/IHumanThighSeparationParams";

/**
 * F1 specimen parameter preset for proximal thigh medial separation
 * (`ESTIMATE` in `f1-rules.md`): 0.5 mm clearance per thigh (1.0 mm combined
 * inter-thigh gap) with matching 0.5 mm C2 quartic smoothing radius, 128-point
 * coarse medial search, and `1e-7` rad bracketed refinement tolerance.
 *
 * Provisional status: single-specimen calibrated clearance preset; replace
 * once soft-tissue contact compression and posture-coupled adductor geometry
 * are calibrated across subjects.
 */
export const HUMAN_F1_THIGH_SEPARATION_PARAMS: IHumanThighSeparationParams = {
  clearanceMm: 0.5,
  smoothingRadiusMm: 0.5,
  angularSamples: 128,
  refinementTolerance: 1e-7,
};
