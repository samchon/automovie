import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import { DEGREES } from "./DEGREES";

/**
 * Trajopt's trajectory settings (`OptimizeProblem`, `problem_description.cpp`
 * lines 247-250 at commit 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c,
 * BSD-2-Clause): `max_iter_` 40, `max_merit_coeff_increases_` 5,
 * `min_approx_improve_frac_` .001, `improve_ratio_threshold_` .2 and
 * `merit_error_coeff_` 20; with the sco defaults in this model's units.
 */
export const TRAJECTORY: Readonly<
  Partial<IAutoMovieMotionHumanSequentialConvex.IParameters>
> = {
  maxIter: 40,
  maxMeritCoeffIncreases: 5,
  minApproxImproveFrac: 0.001,
  improveRatioThreshold: 0.2,
  meritErrorCoeff: 20,
  trustBoxSize: 0.1 * DEGREES,
  minTrustBoxSize: 1e-4 * DEGREES,
  cntTolerance: 1e-4 * 1000,
};
