/** A margin was read below zero. */
export interface IMotionCertificateViolated {
  success: false;
  type: "violated";

  /** The violated margin's place in the list. */
  index: number;

  /** The second it was read. */
  time: number;

  /** The negative margin. */
  margin: number;
}
