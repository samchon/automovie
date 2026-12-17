
import type { IAutoMovieHumanF1Engineering } from "../f1-contracts/IAutoMovieHumanF1Engineering";
import type { IHumanEngineeringResponseRow } from "./IHumanEngineeringResponseRow";

/**
 * Injectable statistical survey priors and engineering falsifier sweep
 * controls for `resolveHumanEngineeringCases`.
 *
 * Scientific and statistical basis:
 * - Survey endpoint ratios follow Gaussian quantile scaling `1 ± z * (sd / mean)`
 *   (`Source`: ANSUR II female `n = 1986` and ANSUR 1988 `n = 2208` for
 *   underbust and conditional CV/beta covariance matrices).
 * - Conditional bust-only endpoint uses residual variance `sqrt(1 - rho^2)`
 *   where `rho` is the delta-method correlation approximation (`ESTIMATE` /
 *   provisional mixed-protocol prior `P`, not a multivariate clinical inverse).
 * - Support breadth, tissue/projection, tagged anisotropic, and limb-length
 *   sweeps are engineering falsifiers (`ESTIMATE`), not joint whole-person
 *   population percentiles.
 */
export interface IHumanEngineeringParams {
  /** Identifier assigned to the unmodified baseline specimen case. */
  readonly baselineCaseId: string;
  /** Raw driver mode assigned to the baseline specimen case. */
  readonly baselineMode: IAutoMovieHumanF1Engineering.IResolvedCase["rawDrivers"]["mode"];
  /** Normal quantile `z` for lower/upper survey endpoints (e.g. `1.645` for 5th/95th). */
  readonly quantileZ: number;
  /** Survey site `(sd / mean)` ratios for the five trunk tape sites. */
  readonly siteCv: Record<keyof IAutoMovieHumanF1Engineering.IRatios, number>;
  /**
   * Conditional bust correlation `rho` used in `sqrt(1 - rho^2)`.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly bustConditionalRho: number;
  /** Predictor CVs `[hip, omphalion, underbust, bust, neck]` for conditional limb regression. */
  readonly predictorCvs: readonly [number, number, number, number, number];
  /** Conditional regression rows mapping trunk tape deviations to limb site scales. */
  readonly limbResponses: readonly IHumanEngineeringResponseRow[];
  /** Offsets (mm) added to `base.hipJointCentreBreadth` for hip-support sweep cases. */
  readonly supportBreadthDeltasMm: readonly number[];
  /** Multiplicative ratios for breast-projection and full-tissue sweep cases. */
  readonly tissueScaleRatios: readonly number[];
  /** Base fractional perturbation and spread for tagged anisotropic depth/breadth cases. */
  readonly taggedPerturbation: {
    readonly baseDelta: number;
    readonly spreadDelta: number;
    readonly siteDivisor: number;
    readonly hipBreadthShiftMm: number;
  };
  /** Multiplicative ratios for individual and combined limb-length falsifier cases. */
  readonly lengthScaleRatios: readonly number[];
  /** Qualification statements attached to every emitted case record. */
  readonly qualifications: readonly string[];
}
