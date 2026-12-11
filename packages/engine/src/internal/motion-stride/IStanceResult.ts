import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionStride,
  IAutoMovieValidation,
} from "@automovie/interface";

/** One admitted stance or its preparation refusal. */
export type IStanceResult = IAutoMovieValidation<
  IAutoMovieMotionStride.IStance,
  IAutoMovieConstraintError
>;
