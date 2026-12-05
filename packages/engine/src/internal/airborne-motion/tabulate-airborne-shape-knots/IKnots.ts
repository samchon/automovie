import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";

/**
 * Parallel owned arrays of increasing seconds and sampled poses.
 */
export interface IKnots {
  times: number[];
  knots: AutoMovieEngineKinematics.IPosedBody[];
}
