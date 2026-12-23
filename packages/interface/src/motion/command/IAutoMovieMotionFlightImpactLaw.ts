/**
 * Find the first contact with a translating plane.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionFlightImpactLaw {
  /** The selected flight law. */
  readonly type: "flightImpact";

  /**
   * Earlier `flightLaunch` slot in the same definition. A
   * `flightContinuation` ends the bounce sequence.
   */
  readonly flight: string;

  /** Name of the plane binding. */
  readonly plane: string;
}
