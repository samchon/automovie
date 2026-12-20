import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../../motion/chain/AutoMovieGeometryMotionKinematics";

/**
 * One chain's orientation.
 */
export interface IOrientChainEffector {
  (
    fitted: IAutoMoviePose,
    near?: IAutoMovieFitChainToTargetProps["near"],
    capture?: AutoMovieGeometryMotionKinematics.IChainEffectorReading,
  ): IAutoMoviePose;
}
