import type { IHumanNostrilAdvanceParams } from "../nostril-advance/IHumanNostrilAdvanceParams";

/**
 * F1 specimen parameter preset for anterior nostril-cutter translation under
 * nasal caliper variation (`ESTIMATE` in `f1-rules.md`): 6.5 mm on coupled
 * growth (1.30 mm at +20% / +20%) and 8 mm on depth-over-breadth excess
 * (0.80 mm at breadth -10%, 1.60 mm at depth +20%, 2.40 mm at depth +20% /
 * breadth -10%).
 *
 * Provisional status: single-specimen calibrated starting values for an
 * immature two-coefficient surrogate; replace once nostril placement derives
 * directly from realized alar-rim and columella-floor loft geometry.
 */
export const HUMAN_F1_NOSTRIL_ADVANCE_PARAMS: IHumanNostrilAdvanceParams = {
  coupledMm: 6.5,
  excessMm: 8,
};
