import type { IMotionSpan } from "./IMotionSpan";

/** A margin was read below zero. */
export interface IMotionCertificateViolated {
  success: false;
  type: "violated";

  /** The violated margin's place in the list. */
  index: number;

  /** The unproven span that holds `time`. */
  span: IMotionSpan;

  /** The second it was read. */
  time: number;

  /** The negative margin. */
  margin: number;

  /** The spans proven for each margin, in the order of the list. */
  proven: readonly (readonly IMotionSpan[])[];
}
