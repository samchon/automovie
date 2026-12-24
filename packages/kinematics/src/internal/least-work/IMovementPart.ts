import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A time in which what a statement compares is smooth. One second alone has no length. */
export interface IMovementPart extends IAutoMovieMotionInterval {
  /** Whether nothing that is compared moves in it, so that both ends tell all of it. */
  readonly still: boolean;
}
