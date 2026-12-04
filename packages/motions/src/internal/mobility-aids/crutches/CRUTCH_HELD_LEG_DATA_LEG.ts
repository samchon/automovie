import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";
import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "../../../posture/internal/HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";

/*
 * Trajopt's sco settings for a joint-space trajectory (`OptimizeProblem`,
 * src/trajopt/problem_description.cpp lines 244-257, github.com/joschu/trajopt
 * at commit 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c, BSD-2-Clause), the same
 * the arm trajectory is solved at (`HumanArmOptimiser`), its boxes read in this
 * trajectory's degrees.
 */
export const CRUTCH_HELD_LEG_DATA_LEG: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters> = {
  ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
  maxIter: 40,
  minApproxImproveFrac: 0.001,
  improveRatioThreshold: 0.2,
  meritErrorCoeff: 20,
  trustBoxSize: (0.1 * 180) / Math.PI,
  minTrustBoxSize: (1e-4 * 180) / Math.PI,
};
