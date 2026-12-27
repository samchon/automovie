/** How one relaxed person stands, by the clinical abduction of a joint on either side, in degrees. */
export interface IHumanCaptureStand {
  /** From the plumb line to the arm that hangs beside the trunk. */
  readonly UpperArm: number;

  /** From the plumb line to the thigh, outwards. */
  readonly UpperLeg: number;

  /** From the shank to the foot whose sole lies on the floor. */
  readonly Foot: number;
}
