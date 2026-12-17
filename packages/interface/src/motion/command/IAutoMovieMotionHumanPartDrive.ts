import type { IAutoMovieMotionHumanDriveKeys } from "./IAutoMovieMotionHumanDriveKeys";

/** Drive an articulation of a prop that no hand has to move. */
export interface IAutoMovieMotionHumanPartDrive<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "drive";

  /** The articulation and its travel. */
  readonly props: IAutoMovieMotionHumanDriveKeys<Instant>;
}
