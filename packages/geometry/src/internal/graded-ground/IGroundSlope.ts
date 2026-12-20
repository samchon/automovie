/** A height over the plan with its climb along both axes. */
export interface IGroundSlope {
  /** Height, metres. */
  value: number;

  /** Climb for each metre along `+X`. */
  x: number;

  /** Climb for each metre along `+Z`. */
  z: number;
}
