import type { IAutoMovieMotionHumanPrimitiveFixedReads } from "./IAutoMovieMotionHumanPrimitiveFixedReads";
import type { IAutoMovieMotionHumanPrimitiveSampledReads } from "./IAutoMovieMotionHumanPrimitiveSampledReads";

/**
 * A tagged dependency declaration: one fixed channel set or a set sampled per
 * second.
 */
export type IAutoMovieMotionHumanPrimitiveReads =
  | IAutoMovieMotionHumanPrimitiveFixedReads
  | IAutoMovieMotionHumanPrimitiveSampledReads;
