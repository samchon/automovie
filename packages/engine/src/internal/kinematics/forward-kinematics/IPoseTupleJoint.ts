import type { IPreparedRigJoint } from "./IPreparedRigJoint";

/** A tuple joint's admission and its write into the composed slots. */
export interface IPoseTupleJoint {
  /**
   * The articulation of its clinical coordinates.
   */
  readonly admit: IPreparedRigJoint["admit"];

  /**
   * The write of its articulation into its composed slot.
   */
  readonly write: IPreparedRigJoint["write"];
}
