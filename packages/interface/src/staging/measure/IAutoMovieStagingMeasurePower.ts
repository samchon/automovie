/** Mechanical power of all joints of a body together, watts. */
export interface IAutoMovieStagingMeasurePower {
  /** The variant. */
  readonly type: "power";

  /** The body. */
  readonly body: string;
}
