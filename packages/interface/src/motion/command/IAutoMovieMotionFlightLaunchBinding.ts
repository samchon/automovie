import type { IAutoMovieMotionFlightLaunch } from "./IAutoMovieMotionFlightLaunch";

/** One generation of inputs for a moving sphere. */
export interface IAutoMovieMotionFlightLaunchBinding {
  /** The input category. */
  readonly type: "flightLaunch";

  /** Name in the binding environment. */
  readonly name: string;

  /** Revision of this binding. Advance it whenever an observed input changes. */
  readonly generation: number;

  /** Owned inputs, stable for this generation and its returned readers. */
  readonly value: IAutoMovieMotionFlightLaunch;
}
