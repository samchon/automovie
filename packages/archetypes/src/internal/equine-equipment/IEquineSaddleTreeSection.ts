/**
 * A transverse saddle tree section, at its own longitudinal plane.
 */
export interface IEquineSaddleTreeSection {
  /** Longitudinal station in model metres. */
  z: number;

  /** Half the section's transverse width, metres. */
  half: number;

  /** The section's lower bound from the model floor, metres. */
  bottom: number;

  /** The section's upper bound from the model floor, metres. */
  top: number;
}
