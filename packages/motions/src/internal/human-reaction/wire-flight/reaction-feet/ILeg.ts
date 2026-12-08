/**
 * A leg's upper, lower and foot bone indices, toes joint and limb.
 */
export interface ILeg {
  upper: number;
  lower: number;
  foot: number;
  toes: "leftToes" | "rightToes";
  limb: "leftLeg" | "rightLeg";
}
