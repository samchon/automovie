import type { IAutoMovieMotionMovementClothClosure } from "./IAutoMovieMotionMovementClothClosure";

/** One button closed or opened. */
export interface IAutoMovieMotionMovementClothClosureButton extends IAutoMovieMotionMovementClothClosure.IHands {
  readonly type: "button";

  /** The site's id. */
  readonly id: string;

  /** Close the button when true, open it when false. */
  readonly close: boolean;

  /**
   * Free radius of the circular opening in metres at this stroke.
   * Omit only when declaring timing. Passage requires this measurement.
   *
   * @exclusiveMinimum 0
   */
  readonly aperture?: number;

  /** The film second the grip takes the button. */
  readonly start: number;

  /** The film second the stroke ends, after `start`. */
  readonly end: number;
}
