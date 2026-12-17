/** Level or evenly sloping ground. */
export interface IAutoMovieEnvironmentReliefPlane {
  /** Discriminator. */
  type: "plane";

  /** Height at the origin, metres; 0 when absent. */
  height?: number;

  /** Climb for each metre along `+X`; level when absent. */
  risePerX?: number;

  /** Climb for each metre along `+Z`; level when absent. */
  risePerZ?: number;
}
