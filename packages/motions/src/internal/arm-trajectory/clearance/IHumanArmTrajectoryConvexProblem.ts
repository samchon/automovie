import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

/** The arm subproblem and the original-to-interleaved variable map. */
export interface IHumanArmTrajectoryConvexProblem extends IAutoMovieMotionHumanQuadraticProgram.IProblem {
  /** Joint steps precede auxiliary coordinates in the original order. */
  order?: readonly number[];
}
