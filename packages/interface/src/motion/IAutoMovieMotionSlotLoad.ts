import type { IAutoMovieMotionSlot } from "./IAutoMovieMotionSlot";

/** The weight overlapping claims bear exceeds the slot's load. */
export interface IAutoMovieMotionSlotLoad {
  /** Refused. */
  success: false;

  /** The variant. */
  type: "load";

  /** The overlapping claims whose weights sum past the load. */
  conflicts: IAutoMovieMotionSlot.IClaim[];
}
