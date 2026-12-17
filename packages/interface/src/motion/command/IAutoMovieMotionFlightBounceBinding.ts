import type { IAutoMovieMotionFlightBounce } from "./IAutoMovieMotionFlightBounce";

/** One generation of inputs for a moving sphere. */
export interface IAutoMovieMotionFlightBounceBinding {
  /** The input category. */
  readonly type: "flightBounce";

  /** Name in the binding environment. */
  readonly name: string;

  /** Revision of this binding. Advance it whenever an observed input changes. */
  readonly generation: number;

  /** Owned inputs, stable for this generation and its returned readers. */
  readonly value: IAutoMovieMotionFlightBounce;
}
