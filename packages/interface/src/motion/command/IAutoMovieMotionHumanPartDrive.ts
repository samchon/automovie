import type { IAutoMovieMotionHumanDriveKeys } from "./IAutoMovieMotionHumanDriveKeys";

/** Prepare a scalar drive when a preceding action has established its keys. */
export interface IAutoMovieMotionHumanPartDrive {
  /** Drive a prop articulation. */
  readonly type: "drive";

  /** Live key values with explicit tangent policies. */
  readonly props: IAutoMovieMotionHumanDriveKeys;
}
