import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A time in which what a statement compares is smooth. One second alone has no length. */
export interface IMovementPart extends IAutoMovieMotionInterval {
  /** Whether nothing that is compared moves in it, so that both ends tell all of it. */
  readonly still: boolean;

  /**
   * Set where all curves rest but one of them only stands for the frame that is read. That frame is read again,
   * and the fit of the curve tells by itself where nothing bounds it.
   */
  readonly fitted?: true;
}
