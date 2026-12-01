import type { IAutoMovieMotionHumanHeldWork } from "./IAutoMovieMotionHumanHeldWork";

/** The holding hand's fingers drive the prop's articulations. */
export interface IAutoMovieMotionHumanHeldWorkDriven
  extends IAutoMovieMotionHumanHeldWork.IBase {
  /** Discriminator: a drive. */
  type: "drive";

  /** The articulations the holding hand's fingers drive, over one span. */
  drive: readonly IAutoMovieMotionHumanHeldWork.IDrive[];

  /** Absent from a drive. */
  at?: never;

  /** Absent from a drive. */
  take?: never;

  /** Absent from a drive. */
  push?: never;
}
