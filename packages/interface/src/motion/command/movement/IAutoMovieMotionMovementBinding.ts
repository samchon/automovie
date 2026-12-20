import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/** A named movement in this invocation. */
export interface IAutoMovieMotionMovementBinding {
  /** The input category. */
  readonly type: "movement";

  /** Name in the binding environment. */
  readonly name: string;

  readonly value: IAutoMovieMotionMovement;
}
