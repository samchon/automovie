import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/** One declared movement and its revision. */
export interface IAutoMovieMotionMovementBinding {
  /** The input category. */
  readonly type: "movement";

  /** Name in the binding environment. */
  readonly name: string;

  /** Revision of this binding. Advance it whenever an observed input changes. */
  readonly generation: number;

  /** Owned inputs, stable for this generation and its returned readers. */
  readonly value: IAutoMovieMotionMovement;
}
