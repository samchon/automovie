import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import { DEGREES } from "./DEGREES";

/**
 * Trajopt's trajectory settings (`OptimizeProblem`, `problem_description.cpp`
 * lines 247-250 at commit 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c,
 * BSD-2-Clause): `max_iter_` 40, `min_approx_improve_frac_` .001,
 * `improve_ratio_threshold_` .2 and `merit_error_coeff_` 20; with the sco
 * defaults that carry a unit read in this model's units: trajopt's joint
 * variables are radians, so its box (`trust_box_size_` 0.1) and its least box
 * (`min_trust_box_size_` 1e-4) are in coordinate units, near a degree each; its
 * distances are metres, so its constraint tolerance (`cnt_tolerance_` 1e-4) is
 * in this model's millimetres.
 */
export const TRAJECTORY: Readonly<
  Partial<IAutoMovieMotionHumanSequentialConvex.IParameters>
> = {
  maxIter: 40,
  minApproxImproveFrac: 0.001,
  improveRatioThreshold: 0.2,
  meritErrorCoeff: 20,
  trustBoxSize: 0.1 * DEGREES,
  minTrustBoxSize: 1e-4 * DEGREES,
  cntTolerance: 1e-4 * 1000,
};
