import type { IAutoMovieMotionFlightPlane } from "./IAutoMovieMotionFlightPlane";

/** One generation of inputs for a moving sphere. */
export interface IAutoMovieMotionFlightPlaneBinding {
  /** The input category. */
  readonly type: "flightPlane";

  /** Name in the binding environment. */
  readonly name: string;

  /** Revision of this binding. Advance it whenever an observed input changes. */
  readonly generation: number;

  /** Owned inputs, stable for this generation and its returned readers. */
  readonly value: IAutoMovieMotionFlightPlane;
}
