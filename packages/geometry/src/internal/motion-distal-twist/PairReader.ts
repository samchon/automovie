import { AutoMovieGeometryMotionJointProjection } from "../../motion/chain/AutoMovieGeometryMotionJointProjection";
import type { AutoMovieGeometryMotionJointProjectionPairReader } from "../../motion/chain/AutoMovieGeometryMotionJointProjectionPairReader";

/**
 * A paired effector projection, which may carry its wrist chord bound.
 */
export type PairReader = AutoMovieGeometryMotionJointProjectionPairReader &
  AutoMovieGeometryMotionJointProjection.IChorded;
