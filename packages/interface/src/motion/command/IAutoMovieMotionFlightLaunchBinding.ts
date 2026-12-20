import type { IAutoMovieMotionFlightLaunch } from "./IAutoMovieMotionFlightLaunch";

/** Launch conditions of a moving sphere. */
export interface IAutoMovieMotionFlightLaunchBinding {
  /** The input category. */
  readonly type: "flightLaunch";

  /** Name in the binding environment. */
  readonly name: string;

  readonly value: IAutoMovieMotionFlightLaunch;
}
