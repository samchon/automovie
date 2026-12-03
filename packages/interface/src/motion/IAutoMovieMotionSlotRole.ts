import type { IAutoMovieMotionSlot } from "./IAutoMovieMotionSlot";

/** A claim's role is not one its slot admits, or it names no slot. */
export interface IAutoMovieMotionSlotRole {
  /** Refused. */
  success: false;

  /** The variant. */
  type: "role";

  /** The refused claim. */
  claim: IAutoMovieMotionSlot.IClaim;
}
