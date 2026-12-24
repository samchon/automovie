/** A critically damped approach, which comes near its end and never passes it. */
export interface IAutoMovieStagingPaceDamped {
  /** The variant. */
  readonly type: "damped";

  /**
   * Natural frequency, hertz.
   *
   * @exclusiveMinimum 0
   */
  readonly frequency: number;
}
