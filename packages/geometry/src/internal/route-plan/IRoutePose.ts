/** A body's place and heading on the plan. */
export interface IRoutePose {
  /** World metres. */
  readonly x: number;
  readonly z: number;
  /** Radians about `+Y`: 0 faces `+Z`, a quarter turn faces `+X`. */
  readonly heading: number;
}
