import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

/**
 * Sco's defaults (`BasicTrustRegionSQPParameters`,
 * tesseract-robotics/trajopt 23335de0, `trajopt_sco/src/optimizers.cpp`), each
 * in the problem's own units: radians and metres.
 */
export const HUMAN_SEQUENTIAL_CONVEX_DEFAULTS: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters> =
  {
    improveRatioThreshold: 0.25,
    minTrustBoxSize: 1e-4,
    minApproxImprove: 1e-4,
    minApproxImproveFrac: -Infinity,
    maxIter: 50,
    trustShrinkRatio: 0.1,
    trustExpandRatio: 1.5,
    cntTolerance: 1e-4,
    maxMeritCoeffIncreases: 5,
    maxQpSolverFailures: 3,
    meritCoeffIncreaseRatio: 10,
    meritErrorCoeff: 10,
    inflateConstraintsIndividually: true,
    trustBoxSize: 0.1,
  };
