import { AutoMovieCoreMotionJointProjection } from "../../motion/AutoMovieCoreMotionJointProjection";
import type { AutoMovieCoreMotionJointProjectionPairReader } from "../../motion/AutoMovieCoreMotionJointProjectionPairReader";

/**
 * A paired effector projection, which may carry its wrist chord bound.
 */
export type PairReader = AutoMovieCoreMotionJointProjectionPairReader &
  AutoMovieCoreMotionJointProjection.IChorded;
