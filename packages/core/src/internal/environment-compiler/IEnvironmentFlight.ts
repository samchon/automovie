/** The equal steps of a flight, as sized. */
export interface IEnvironmentFlight {
  /** Number of risers, and of treads, the last at the upper floor. */
  readonly count: number;

  /** Height of one riser, metres. */
  readonly riser: number;

  /** Depth of one tread along the run, metres. */
  readonly going: number;

  /** Length of the run on the plan, metres. */
  readonly run: number;
}
