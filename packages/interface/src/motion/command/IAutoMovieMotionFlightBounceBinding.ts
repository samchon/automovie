import type { IAutoMovieMotionFlightBounce } from "./IAutoMovieMotionFlightBounce";

/**
 * Impact properties of a moving sphere.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionFlightBounceBinding {
  /** The input category. */
  readonly type: "flightBounce";

  /** Name in the binding environment. */
  readonly name: string;

  readonly value: IAutoMovieMotionFlightBounce;
}
