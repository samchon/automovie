import type { IAutoMovieMotionHumanDriveKeys } from "./IAutoMovieMotionHumanDriveKeys";

/**
 * Drive an articulation of a prop that no hand has to move.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartDrive<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "drive";

  /** The articulation and its travel. */
  readonly props: IAutoMovieMotionHumanDriveKeys<Instant>;
}
