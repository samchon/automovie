import { AutoMovieCoreMotionJointProjection } from "../../motion/retarget/AutoMovieCoreMotionJointProjection";
import type { AutoMovieCoreMotionJointProjectionPairReader } from "../../motion/retarget/AutoMovieCoreMotionJointProjectionPairReader";

/**
 * A paired effector projection, which may carry its wrist chord bound.
 */
export type PairReader = AutoMovieCoreMotionJointProjectionPairReader &
  AutoMovieCoreMotionJointProjection.IChorded;
