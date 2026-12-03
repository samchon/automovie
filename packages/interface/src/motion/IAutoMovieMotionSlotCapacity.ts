import type { IAutoMovieMotionSlot } from "./IAutoMovieMotionSlot";

/** More claims overlap on a slot than its capacity admits. */
export interface IAutoMovieMotionSlotCapacity {
  /** Refused. */
  success: false;

  /** The variant. */
  type: "capacity";

  /** The overlapping claims, the first beyond capacity last. */
  conflicts: IAutoMovieMotionSlot.IClaim[];
}
