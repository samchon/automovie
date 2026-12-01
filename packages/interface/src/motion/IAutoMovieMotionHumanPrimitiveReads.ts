import type { IAutoMovieMotionHumanPrimitiveFixedReads } from "./IAutoMovieMotionHumanPrimitiveFixedReads";
import type { IAutoMovieMotionHumanPrimitiveSampledReads } from "./IAutoMovieMotionHumanPrimitiveSampledReads";

/**
 * A tagged dependency declaration: one fixed channel set or a set sampled per
 * second.
 *
 * @todo Delete once every command returns
 *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while the
 *   motion plays.
 */
export type IAutoMovieMotionHumanPrimitiveReads =
  | IAutoMovieMotionHumanPrimitiveFixedReads
  | IAutoMovieMotionHumanPrimitiveSampledReads;
