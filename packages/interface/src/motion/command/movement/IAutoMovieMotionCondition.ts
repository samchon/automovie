import type { IAutoMovieMotionConditionAtStop } from "./IAutoMovieMotionConditionAtStop";
import type { IAutoMovieMotionConditionClear } from "./IAutoMovieMotionConditionClear";
import type { IAutoMovieMotionConditionFacing } from "./IAutoMovieMotionConditionFacing";
import type { IAutoMovieMotionConditionStanding } from "./IAutoMovieMotionConditionStanding";
import type { IAutoMovieMotionConditionWith } from "./IAutoMovieMotionConditionWith";

/**
 * What must be true of the finished film. A condition moves nothing: it reads
 * the prepared movements of every subject it names, people included, and its
 * answer is an {@link IAutoMovieMotionConditionVerdict}.
 */
export type IAutoMovieMotionCondition =
  | IAutoMovieMotionConditionAtStop
  | IAutoMovieMotionConditionClear
  | IAutoMovieMotionConditionFacing
  | IAutoMovieMotionConditionStanding
  | IAutoMovieMotionConditionWith;
