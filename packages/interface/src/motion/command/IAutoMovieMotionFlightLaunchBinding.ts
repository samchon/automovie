import type { IAutoMovieMotionFlightLaunch } from "./IAutoMovieMotionFlightLaunch";

/**
 * Launch conditions of a moving sphere.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionFlightLaunchBinding {
  /** The input category. */
  readonly type: "flightLaunch";

  /** Name in the binding environment. */
  readonly name: string;

  readonly value: IAutoMovieMotionFlightLaunch;
}
