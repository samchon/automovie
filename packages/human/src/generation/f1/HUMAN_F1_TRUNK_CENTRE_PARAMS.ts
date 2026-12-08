import type { IHumanTrunkCentreParams } from "../../internal/trunk-connections/trunk-centre/IHumanTrunkCentreParams";

/**
 * F1 specimen parameter preset for trunk centre-line smoothing (`ESTIMATE` in
 * `f1-rules.md` / `AutoMovieHumanF1TrunkCentre`): Gaussian bandwidth equal to
 * 0.5 of mean guide reach (~52.5 mm on F1's 105 mm mean reach), 1440-phase
 * polar area-centroid quadrature, and 0.01 mm storage rounding.
 *
 * Provisional status: single-specimen calibrated smoothing share; multi-subject
 * validation is needed to confirm star-shape margin vs column-slant trade-off
 * across body builds.
 */
export const HUMAN_F1_TRUNK_CENTRE_PARAMS: IHumanTrunkCentreParams = {
  scaleShare: 0.5,
  quadraturePhases: 1440,
  quantizationStepMm: 0.01,
};
