import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
} from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../../motion/evaluation/AutoMovieCoreMotionKinematics";

/**
 * One chain's orientation.
 */
export interface IOrientChainEffector {
  (
    fitted: IAutoMoviePose,
    near?: IAutoMovieFitChainToTargetProps["near"],
    capture?: AutoMovieCoreMotionKinematics.IChainEffectorReading,
  ): IAutoMoviePose;
}
