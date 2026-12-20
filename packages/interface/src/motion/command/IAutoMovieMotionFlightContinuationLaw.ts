/** Prepare the outgoing trajectory after contact. */
export interface IAutoMovieMotionFlightContinuationLaw {
  /** The selected flight law. */
  readonly type: "flightContinuation";

  /** An earlier impact or receive command of kind flightImpact. */
  readonly impact: string;

  /** Name of the bounce binding. */
  readonly bounce: string;
}
