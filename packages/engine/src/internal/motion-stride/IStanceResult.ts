import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionStride,
  IAutoMovieResult,
} from "@automovie/interface";

/** One admitted stance or its preparation refusal. */
export type IStanceResult = IAutoMovieResult<
  IAutoMovieMotionStride.IStance,
  IAutoMovieConstraintError
>;
