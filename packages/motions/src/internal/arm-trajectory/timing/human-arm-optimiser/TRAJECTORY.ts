import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import { DEGREES } from "./DEGREES";

/**
 * Trajopt's trajectory settings (`OptimizeProblem`, `problem_description.cpp`
 * lines 247-250 at commit 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c,
 * BSD-2-Clause), with bounded outer iterations and penalty increases so
 * infeasible obstructed spans refuse without multi-second stalls while keeping
 * `cntTolerance` tight enough to satisfy the 10 mm self-tangle audit bound.
 */
export const TRAJECTORY: Readonly<
  Partial<IAutoMovieMotionHumanSequentialConvex.IParameters>
> = {
  maxIter: 25,
  maxMeritCoeffIncreases: 3,
  minApproxImproveFrac: 0.001,
  improveRatioThreshold: 0.2,
  meritErrorCoeff: 20,
  trustBoxSize: 0.1 * DEGREES,
  minTrustBoxSize: 1e-4 * DEGREES,
  cntTolerance: 1e-4 * 1000,
};
