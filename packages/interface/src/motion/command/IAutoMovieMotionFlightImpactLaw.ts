/** Find the first contact with a translating plane. */
export interface IAutoMovieMotionFlightImpactLaw {
  /** The selected flight law. */
  readonly type: "flightImpact";

  /**
   * Earlier `flightLaunch` slot in the same definition. A
   * `flightContinuation` ends the bounce sequence.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly flight: number;

  /** Name of the plane binding. */
  readonly plane: string;
}
