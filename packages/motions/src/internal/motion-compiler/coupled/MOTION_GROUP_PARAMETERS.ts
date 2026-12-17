import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "./HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";

/**
 * What TrajOpt sets for a problem of costs and constraints over a trajectory
 * (`OptimizeProblem`, tesseract-robotics/trajopt 23335de0,
 * `trajopt/src/problem_description.cpp`).
 */
export const MOTION_GROUP_PARAMETERS: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters> =
  {
    ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
    maxIter: 40,
    minApproxImproveFrac: 0.001,
    improveRatioThreshold: 0.2,
    meritErrorCoeff: 20,
  };
