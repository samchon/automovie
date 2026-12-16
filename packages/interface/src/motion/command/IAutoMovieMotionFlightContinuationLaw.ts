/** Prepare the outgoing trajectory after contact. */
export interface IAutoMovieMotionFlightContinuationLaw {
  /** The selected flight law. */
  readonly type: "flightContinuation";

  /**
   * Earlier impact slot in the same definition.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly impact: number;

  /** Name of the bounce binding. */
  readonly bounce: string;
}
