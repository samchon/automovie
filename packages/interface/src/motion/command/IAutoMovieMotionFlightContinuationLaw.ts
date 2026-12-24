/**
 * Prepare the outgoing trajectory after contact.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionFlightContinuationLaw {
  /** The selected flight law. */
  readonly type: "flightContinuation";

  /** An earlier impact or receive command of kind flightImpact. */
  readonly impact: string;

  /** Name of the bounce binding. */
  readonly bounce: string;
}
