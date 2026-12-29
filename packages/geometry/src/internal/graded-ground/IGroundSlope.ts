/** A height over the plan with its climb along both axes. */
export interface IGroundSlope {
  /** Height, metres. */
  value: number;

  /** Climb for each metre along `+X`. */
  x: number;

  /** Climb for each metre along `+Z`. */
  z: number;

  /** Unit plan direction from the first side to the second. */
  across?: Pick<IGroundSlope, "x" | "z">;

  /** Incident climbs on the two sides of an authored crease. */
  sides?: readonly Pick<IGroundSlope, "x" | "z">[];
}
