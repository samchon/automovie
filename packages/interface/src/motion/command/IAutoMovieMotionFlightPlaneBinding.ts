import type { IAutoMovieMotionFlightPlane } from "./IAutoMovieMotionFlightPlane";

/**
 * Moving plane on the flight clock.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionFlightPlaneBinding {
  /** The input category. */
  readonly type: "flightPlane";

  /** Name in the binding environment. */
  readonly name: string;

  readonly value: IAutoMovieMotionFlightPlane;
}
