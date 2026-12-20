/** Prepare the outgoing trajectory after contact. */
export interface IAutoMovieMotionFlightContinuationLaw {
  /** The selected flight law. */
  readonly type: "flightContinuation";

  /** Id of the earlier impact command in this definition. */
  readonly impact: string;

  /** Name of the bounce binding. */
  readonly bounce: string;
}
