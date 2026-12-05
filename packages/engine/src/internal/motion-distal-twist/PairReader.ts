import { AutoMovieEngineMotionJointProjection } from "../../motion/AutoMovieEngineMotionJointProjection";
import type { IAutoMovieEngineMotionJointProjectionPairReader } from "../../motion/IAutoMovieEngineMotionJointProjectionPairReader";

/**
 * A paired effector projection, which may carry its wrist chord bound.
 */
export type PairReader = IAutoMovieEngineMotionJointProjectionPairReader &
  AutoMovieEngineMotionJointProjection.IChorded;
