import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionError,
} from "@automovie/interface";

/** A finding of a movement, as its output publishes it. */
export type MovementError = IAutoMovieConstraintError | IAutoMovieMotionError;
