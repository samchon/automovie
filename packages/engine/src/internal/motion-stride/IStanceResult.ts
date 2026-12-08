import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionStride,
} from "@automovie/interface";

/** One admitted stance or its preparation refusal. */
export type IStanceResult =
  | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionStride.IStance>
  | IAutoMovieMotionStride.IFailure;
