import type { IAutoMovieMotionMovementClothClosure } from "./IAutoMovieMotionMovementClothClosure";

/** One button closed or opened. */
export interface IAutoMovieMotionMovementClothClosureButton extends IAutoMovieMotionMovementClothClosure.IHands {
  readonly type: "button";

  /** The site's id. */
  readonly id: string;

  /** Close the button when true, open it when false. */
  readonly close: boolean;

  /** The film second the grip takes the button. */
  readonly start: number;

  /** The film second the stroke ends, after `start`. */
  readonly end: number;
}
