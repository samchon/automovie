import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
} from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../../../motion/AutoMovieEngineMotionKinematics";

/**
 * One chain's orientation.
 */
export interface IOrientChainEffector {
  (
    fitted: IAutoMoviePose,
    near?: IAutoMovieFitChainToTargetProps["near"],
    capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
  ): IAutoMoviePose;
}
